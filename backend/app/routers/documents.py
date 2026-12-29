import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Response,
)

from fastapi.responses import FileResponse

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.document import Document

from app.schemas.document import DocumentResponse

from app.services.document_service import (
    MAX_FILE_SIZE,
    UPLOAD_DIR,
    DocumentProcessingError,
    extract_pdf_text,
    save_pdf,
    delete_pdf,
)

from app.services.document_indexing_service import (
    index_saved_document,
)

from app.services.vector_service import (
    delete_document_vectors,
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/documents",
    tags=["Knowledge Library"],
)


# Upload, extract and index a PDF

@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=201,
)
def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    user_id = current_user.id

    filename = (
        file.filename or ""
    ).replace("\\", "/").split("/")[-1]

    if not filename.lower().endswith(".pdf"):

        file.file.close()

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported.",
        )

    if len(filename) > 255:

        file.file.close()

        raise HTTPException(
            status_code=400,
            detail="The filename is too long.",
        )

    try:

        file_content = file.file.read(
            MAX_FILE_SIZE + 1
        )

    finally:

        file.file.close()

    if len(file_content) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="PDF files must not exceed 10 MB.",
        )

    # Release transaction before PDF extraction.

    db.rollback()

    try:

        result = extract_pdf_text(file_content)

    except DocumentProcessingError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    storage_name = None

    try:

        storage_name = save_pdf(file_content)

        document = Document(
            user_id=user_id,
            filename=filename,
            storage_name=storage_name,
            file_size=len(file_content),
            page_count=result["page_count"],
            extracted_pages=result["extracted_pages"],
            status="extracted",
        )

        db.add(document)
        db.flush()
        db.refresh(document)

        document_id = document.id

        db.commit()

    except (SQLAlchemyError, OSError) as error:

        db.rollback()

        if storage_name:

            try:

                delete_pdf(storage_name)

            except OSError:

                logger.exception(
                    "Unable to clean up uploaded PDF"
                )

        logger.exception("Document upload failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to save your document.",
        ) from error

    # Automatically index the saved document.

    try:

        indexed_document = index_saved_document(
            db=db,
            user_id=user_id,
            document_id=document_id,
        )

    except SQLAlchemyError as error:

        db.rollback()

        logger.exception(
            "Unable to update document indexing status"
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Your PDF was saved, but indexing "
                "could not be completed. "
                "Please check your Knowledge Library."
            ),
        ) from error

    if indexed_document is None:

        raise HTTPException(
            status_code=404,
            detail="Document no longer exists.",
        )

    return DocumentResponse.model_validate(
        indexed_document
    )


# List the authenticated user's documents

@router.get(
    "/",
    response_model=list[DocumentResponse],
)
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    documents = db.scalars(

        select(Document)
        .where(
            Document.user_id == current_user.id
        )
        .order_by(
            Document.created_at.desc(),
            Document.id.desc(),
        )

    ).all()

    return documents


# Index an existing document or retry indexing

@router.post(
    "/{document_id}/index",
    response_model=DocumentResponse,
)
def retry_document_indexing(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    user_id = current_user.id

    try:

        document = index_saved_document(
            db=db,
            user_id=user_id,
            document_id=document_id,
        )

    except SQLAlchemyError as error:

        db.rollback()

        logger.exception(
            "Unable to index document %s",
            document_id,
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to complete document indexing.",
        ) from error

    if document is None:

        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    return DocumentResponse.model_validate(document)


# View the original PDF

@router.get("/{document_id}/file")
def view_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    document = db.scalar(

        select(Document).where(
            Document.id == document_id,
            Document.user_id == current_user.id,
        )

    )

    if document is None:

        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    file_path = UPLOAD_DIR / document.storage_name

    if not file_path.is_file():

        raise HTTPException(
            status_code=404,
            detail="The original PDF is unavailable.",
        )

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=document.filename,
        content_disposition_type="inline",
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# Delete document and associated vectors

@router.delete(
    "/{document_id}",
    status_code=204,
)
def remove_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    user_id = current_user.id

    document = db.scalar(

        select(Document)
        .where(
            Document.id == document_id,
            Document.user_id == user_id,
        )
        .with_for_update()

    )

    if document is None:

        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    storage_name = document.storage_name

    # Delete the PostgreSQL record first.

    try:

        db.delete(document)
        db.commit()

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete your document.",
        ) from error

    # Remove associated ChromaDB vectors.

    try:

        delete_document_vectors(
            user_id=user_id,
            document_id=document_id,
        )

    except Exception:

        logger.exception(
            "Unable to remove vectors for document %s",
            document_id,
        )

    # Remove original PDF.

    try:

        delete_pdf(storage_name)

    except OSError:

        logger.exception(
            "Unable to remove original PDF file"
        )

    return Response(status_code=204)