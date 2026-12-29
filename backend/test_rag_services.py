from app.services.chunking_service import create_document_chunks
from app.services.embedding_service import generate_embeddings


pages = [
    {
        "page": 1,
        "text": (
            "Python lists are mutable collections. "
            "Elements can be added, removed and modified. "
        ) * 20
    },
    {
        "page": 2,
        "text": (
            "Tuples are immutable collections in Python. "
            "Their elements cannot be modified after creation. "
        ) * 20
    }
]


chunks = create_document_chunks(pages)

print("Total chunks:", len(chunks))

for chunk in chunks:
    print(
        "Page:", chunk["page"],
        "| Chunk:", chunk["chunk_index"],
        "| Characters:", len(chunk["text"])
    )


texts = [chunk["text"] for chunk in chunks]

embeddings = generate_embeddings(texts)

print("\nTotal embeddings:", len(embeddings))
print("Embedding dimensions:", len(embeddings[0]))


assert len(chunks) == len(embeddings)

assert all(
    len(vector) == 384
    for vector in embeddings
)

assert all(
    len(chunk["text"]) <= 800
    for chunk in chunks
)

print("\nAll RAG service tests passed!")