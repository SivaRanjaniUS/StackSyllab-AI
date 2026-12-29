from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2",
    device="cpu"
)

sentences = [
    "Python lists are mutable collections.",
    "Lists in Python can be modified.",
    "The capital of France is Paris."
]

embeddings = model.encode(
    sentences,
    normalize_embeddings=True
)

print("Embedding model loaded successfully")
print("Embedding shape:", embeddings.shape)

similarities = model.similarity(
    embeddings,
    embeddings
)

print("Similarity scores:")
print(similarities)