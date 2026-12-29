from app.services.vector_service import (
    index_document,
    retrieve_relevant_chunks,
    delete_document_vectors
)


USER_ID = -999001
OTHER_USER_ID = -999002

DOCUMENT_ID = -999001
OTHER_DOCUMENT_ID = -999002


try:

    pages = [
        {
            "page": 1,
            "text": (
                "Python lists are mutable collections. "
                "We can add, remove and modify elements "
                "after creating a list."
            )
        },
        {
            "page": 2,
            "text": (
                "Python tuples are immutable collections. "
                "Their elements cannot be changed "
                "after creation."
            )
        },
        {
            "page": 3,
            "text": (
                "Paris is the capital city of France. "
                "It is famous for the Eiffel Tower."
            )
        }
    ]

    count = index_document(
        user_id=USER_ID,
        document_id=DOCUMENT_ID,
        filename="python_test.pdf",
        extracted_pages=pages
    )

    print("Indexed chunks:", count)

    assert count == 3

    print("\nTEST 1: Semantic retrieval")

    results = retrieve_relevant_chunks(
        user_id=USER_ID,
        query="How can I modify a Python list?",
        document_ids=[DOCUMENT_ID]
    )

    for result in results:

        print("\nFilename:", result["filename"])
        print("Page:", result["page"])
        print("Similarity:", result["similarity"])
        print("Text:", result["text"])

    assert results
    assert results[0]["page"] == 1

    print("\nSemantic retrieval passed!")


    print("\nTEST 2: Cross-user isolation")

    unauthorized_results = retrieve_relevant_chunks(
        user_id=OTHER_USER_ID,
        query="Python lists",
        document_ids=[DOCUMENT_ID]
    )

    assert unauthorized_results == []

    print("Cross-user isolation passed!")


    print("\nTEST 3: Document isolation")

    index_document(
        user_id=USER_ID,
        document_id=OTHER_DOCUMENT_ID,
        filename="other_test.pdf",
        extracted_pages=[
            {
                "page": 1,
                "text": "Python lists support modification."
            }
        ]
    )

    filtered_results = retrieve_relevant_chunks(
        user_id=USER_ID,
        query="Python lists",
        document_ids=[DOCUMENT_ID]
    )

    assert filtered_results

    assert all(
        result["document_id"] == DOCUMENT_ID
        for result in filtered_results
    )

    print("Document isolation passed!")


    print("\nTEST 4: Vector deletion")

    delete_document_vectors(
        USER_ID,
        DOCUMENT_ID
    )

    deleted_results = retrieve_relevant_chunks(
        user_id=USER_ID,
        query="Python lists",
        document_ids=[DOCUMENT_ID]
    )

    assert deleted_results == []

    print("Vector deletion passed!")

    print("\nALL VECTOR SERVICE TESTS PASSED!")


finally:

    delete_document_vectors(
        USER_ID,
        DOCUMENT_ID
    )

    delete_document_vectors(
        USER_ID,
        OTHER_DOCUMENT_ID
    )