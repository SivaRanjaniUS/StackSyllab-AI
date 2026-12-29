from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document

from app.services.vector_service import (
    retrieve_relevant_chunks,
)


def get_learning_context(
    db: Session,
    user_id: int,
    subject: str,
    topic: str,
    knowledge_source: str = "automatic",
) -> dict:

    if knowledge_source == "ai_only":

        return {
            "chunks": [],
            "sources": [],
            "rag_used": False,
        }

    # Retrieve only owned documents that are ready.

    document_ids = list(
        db.scalars(
            select(Document.id).where(
                Document.user_id == user_id,
                Document.status == "ready",
            )
        ).all()
    )

    if not document_ids:

        return {
            "chunks": [],
            "sources": [],
            "rag_used": False,
        }

    query = f"{subject}: {topic}"

    chunks = retrieve_relevant_chunks(
        user_id=user_id,
        query=query,
        document_ids=document_ids,
        top_k=5,
        min_similarity=0.35,
    )

    sources = []
    seen_sources = set()

    for chunk in chunks:

        source_key = (
            chunk["document_id"],
            chunk["page"],
        )

        if source_key in seen_sources:
            continue

        seen_sources.add(source_key)

        sources.append({
            "document_id": chunk["document_id"],
            "filename": chunk["filename"],
            "page": chunk["page"],
        })

    return {
        "chunks": chunks,
        "sources": sources,
        "rag_used": bool(chunks),
    }