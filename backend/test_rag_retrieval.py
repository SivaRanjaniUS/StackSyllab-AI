import app.models

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.document import Document
from app.services.rag_service import get_learning_context


with SessionLocal() as db:

    documents = db.scalars(
        select(Document)
        .where(Document.status == "ready")
        .order_by(Document.id)
    ).all()

    if not documents:

        print("No indexed documents found.")

    else:

        print("\nAVAILABLE INDEXED DOCUMENTS\n")

        for document in documents:

            print(
                "ID:", document.id,
                "| Owner:", document.user_id,
                "| Filename:", document.filename
            )

        selected_id = int(
            input("\nEnter document ID: ")
        )

        document = next(
            (
                doc for doc in documents
                if doc.id == selected_id
            ),
            None
        )

        if document is None:

            print("Invalid document ID.")

        else:

            user_id = document.user_id

            print("\nTesting document:", document.filename)
            print("Document ID:", document.id)
            print("Owner ID:", user_id)

            subject = input("Enter subject: ")
            topic = input("Enter topic: ")

            result = get_learning_context(
                db=db,
                user_id=user_id,
                subject=subject,
                topic=topic,
                knowledge_source="automatic",
            )

            print("\nRAG used:", result["rag_used"])
            print("Retrieved chunks:", len(result["chunks"]))

            for chunk in result["chunks"]:

                print("\nFilename:", chunk["filename"])
                print("Page:", chunk["page"])
                print("Similarity:", chunk["similarity"])
                print("Content:", chunk["text"])

            print("\nUnique source references:")

            for source in result["sources"]:
                print(source)

            ai_only_result = get_learning_context(
                db=db,
                user_id=user_id,
                subject=subject,
                topic=topic,
                knowledge_source="ai_only",
            )

            assert ai_only_result["chunks"] == []
            assert ai_only_result["sources"] == []
            assert ai_only_result["rag_used"] is False

            print("\nAI-only bypass test passed!")