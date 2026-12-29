from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)


CHUNK_SIZE = 800
CHUNK_OVERLAP = 120


def create_document_chunks(
    extracted_pages: list[dict]
) -> list[dict]:

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", " ", ""]
    )

    chunks = []

    for page in extracted_pages:

        page_number = page["page"]
        page_text = page["text"]

        page_chunks = splitter.split_text(page_text)

        for chunk_index, chunk_text in enumerate(page_chunks):

            if not chunk_text.strip():
                continue

            chunks.append({
                "page": page_number,
                "chunk_index": chunk_index,
                "text": chunk_text
            })

    return chunks