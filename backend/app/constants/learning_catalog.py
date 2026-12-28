SUBJECT_CATEGORIES = {
    "Frontend Development": [
        "HTML",
        "CSS",
        "JavaScript",
        "Bootstrap",
        "React",
    ],

    "Backend Development": [
        "Python",
        "Python OOP",
        "Data Structures and Algorithms",
        "Django",
        "Django REST Framework",
        "FastAPI",
    ],

    "Databases": [
        "SQL",
        "MySQL",
        "PostgreSQL",
        "NoSQL",
    ],

    "Artificial Intelligence and Machine Learning": [
        "NumPy",
        "Pandas",
        "Machine Learning",
        "Deep Learning",
        "Neural Networks",
    ],

    "Generative AI": [
        "Large Language Models",
        "Prompt Engineering",
        "Embeddings",
        "RAG",
        "LangChain",
        "AI Agents",
        "LangGraph",
    ],
}


SUPPORTED_SUBJECTS = [
    subject
    for subjects in SUBJECT_CATEGORIES.values()
    for subject in subjects
]


CONTENT_TYPES = {
    "notes": "Study Notes",
    "explanation": "Concept Explanation",
    "code_examples": "Code Examples",
    "quick_revision": "Quick Revision",
    "deep_dive": "Deep Dive",
    "interview_prep": "Interview Preparation",
}


SKILL_LEVELS = [
    "beginner",
    "intermediate",
    "advanced",
]