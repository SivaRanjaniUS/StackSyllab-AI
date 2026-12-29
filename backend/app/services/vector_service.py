from functools import lru_cache
from pathlib import Path

import chromadb

from app.services.chunking_service import create_document_chunks
from app.services.embedding_service import generate_embeddings


CHROMA_DIR = (
    Path(__file__).resolve().parents[2] / "chroma_db"
)

COLLECTION_NAME = "stacksyllab_documents_v1"


@lru_cache(maxsize=1)
def get_chroma_client():

    return chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )


@lru_cache(maxsize=1)
def get_document_collection():

    client = get_chroma_client()

    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=None,
        configuration={
            "hnsw": {
                "space": "cosine"
            }
        }
    )


def delete_document_vectors(
    user_id: int,
    document_id: int
):

    collection = get_document_collection()

    collection.delete(
        where={
            "$and": [
                {"user_id": user_id},
                {"document_id": document_id}
            ]
        }
    )


def index_document(
    user_id: int,
    document_id: int,
    filename: str,
    extracted_pages: list[dict]
) -> int:

    chunks = create_document_chunks(extracted_pages)

    if not chunks:
        raise ValueError("No readable chunks found.")

    collection = get_document_collection()

    # Remove any previous index for this document.
    delete_document_vectors(user_id, document_id)

    try:

        batch_size = 32

        for start in range(0, len(chunks), batch_size):

            batch = chunks[start:start + batch_size]

            texts = [
                chunk["text"]
                for chunk in batch
            ]

            embeddings = generate_embeddings(texts)

            ids = [
                f"{user_id}_{document_id}_{chunk['page']}_{chunk['chunk_index']}"
                for chunk in batch
            ]

            metadatas = [
                {
                    "user_id": user_id,
                    "document_id": document_id,
                    "filename": filename,
                    "page": chunk["page"],
                    "chunk_index": chunk["chunk_index"]
                }
                for chunk in batch
            ]

            collection.upsert(
                ids=ids,
                documents=texts,
                embeddings=embeddings,
                metadatas=metadatas
            )

    except Exception:

        # Remove incomplete indexing results.
        delete_document_vectors(user_id, document_id)
        raise

    return len(chunks)


def retrieve_relevant_chunks(
    user_id: int,
    query: str,
    document_ids: list[int],
    top_k: int = 5,
    min_similarity: float = 0.35
) -> list[dict]:

    if not query.strip() or not document_ids:
        return []

    collection = get_document_collection()

    query_embedding = generate_embeddings([query])[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=max(1, min(top_k, 10)),
        where={
            "$and": [
                {"user_id": user_id},
                {
                    "document_id": {
                        "$in": document_ids
                    }
                }
            ]
        },
        include=[
            "documents",
            "metadatas",
            "distances"
        ]
    )

    relevant_chunks = []

    for text, metadata, distance in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0]
    ):

        similarity = 1 - distance

        if similarity < min_similarity:
            continue

        relevant_chunks.append({
            "text": text,
            "document_id": metadata["document_id"],
            "filename": metadata["filename"],
            "page": metadata["page"],
            "chunk_index": metadata["chunk_index"],
            "similarity": round(similarity, 4)
        })

    return relevant_chunks