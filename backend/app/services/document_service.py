from io import BytesIO
from pathlib import Path
from uuid import uuid4

from pypdf import PdfReader


MAX_FILE_SIZE = 10 * 1024 * 1024

MAX_PAGES = 200

MAX_EXTRACTED_CHARACTERS = 500_000


UPLOAD_DIR = (
    Path(__file__).resolve().parents[2]
    / "uploads"
)


class DocumentProcessingError(Exception):
    pass


def extract_pdf_text(file_content: bytes):

    if not file_content:
        raise DocumentProcessingError(
            "The uploaded file is empty."
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise DocumentProcessingError(
            "PDF files must not exceed 10 MB."
        )

    if not file_content.startswith(b"%PDF-"):
        raise DocumentProcessingError(
            "The uploaded file is not a valid PDF."
        )

    try:

        reader = PdfReader(
            BytesIO(file_content)
        )

        if reader.is_encrypted:
            raise DocumentProcessingError(
                "Password-protected PDFs are not supported."
            )

        page_count = len(reader.pages)

        if page_count > MAX_PAGES:
            raise DocumentProcessingError(
                "PDF files must not exceed 200 pages."
            )

        extracted_pages = []

        total_characters = 0

        for index, page in enumerate(reader.pages):

            text = (page.extract_text() or "").strip()

            if text:

                total_characters += len(text)

                if total_characters > MAX_EXTRACTED_CHARACTERS:
                    raise DocumentProcessingError(
                        "This PDF contains too much text."
                    )

                extracted_pages.append({
                    "page": index + 1,
                    "text": text,
                })

        if not extracted_pages:
            raise DocumentProcessingError(
                "No readable text was found. "
                "Please upload a text-based PDF."
            )

        return {
            "page_count": page_count,
            "extracted_pages": extracted_pages,
        }

    except DocumentProcessingError:
        raise

    except Exception as error:
        raise DocumentProcessingError(
            "Unable to read this PDF. "
            "The file may be damaged or unsupported."
        ) from error


def save_pdf(file_content: bytes):

    UPLOAD_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    storage_name = f"{uuid4().hex}.pdf"

    file_path = UPLOAD_DIR / storage_name

    file_path.write_bytes(file_content)

    return storage_name


def delete_pdf(storage_name: str):

    file_path = UPLOAD_DIR / storage_name

    file_path.unlink(missing_ok=True)