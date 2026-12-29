import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document

from app.services.vector_service import (
    index_document,
    delete_document_vectors,
)


logger = logging.getLogger(__name__)


def index_saved_document(
    db: Session,
    user_id: int,
    document_id: int,
) -> Document | None:

    document = db.scalar(
        select(Document)
        .where(
            Document.id == document_id,
            Document.user_id == user_id,
        )
        .with_for_update()
    )

    if document is None:

        db.rollback()

        return None

    # Avoid unnecessary duplicate indexing.

    if document.status == "ready":

        db.commit()

        return document

    document.status = "processing"

    db.flush()

    try:

        chunk_count = index_document(
            user_id=user_id,
            document_id=document_id,
            filename=document.filename,
            extracted_pages=document.extracted_pages,
        )

    except Exception:

        logger.exception(
            "Indexing failed for document %s",
            document_id,
        )

        try:

            delete_document_vectors(
                user_id=user_id,
                document_id=document_id,
            )

        except Exception:

            logger.exception(
                "Vector cleanup failed for document %s",
                document_id,
            )

        document.status = "indexing_failed"

    else:

        document.status = "ready"

        logger.info(
            "Document %s indexed with %s chunks",
            document_id,
            chunk_count,
        )

    db.commit()

    return document