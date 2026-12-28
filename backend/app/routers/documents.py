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


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/documents",
    tags=["Knowledge Library"],
)


# Upload and process a PDF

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

    # Release the database transaction
    # before processing the PDF.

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

        response = DocumentResponse.model_validate(
            document
        )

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

    return response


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


# Delete a document

@router.delete(
    "/{document_id}",
    status_code=204,
)
def remove_document(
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

    storage_name = document.storage_name

    try:

        db.delete(document)
        db.commit()

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete your document.",
        ) from error

    try:

        delete_pdf(storage_name)

    except OSError:

        logger.exception(
            "Unable to remove original PDF file"
        )

    return Response(status_code=204)