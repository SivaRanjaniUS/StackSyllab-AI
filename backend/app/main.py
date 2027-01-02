from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models

from app.routers.profile import router as profile_router
from app.routers.auth import router as auth_router

from app.routers import learning
from app.routers import documents
from app.routers import quizzes
from app.routers import quiz_attempts
from app.routers import performance
from app.routers import dashboard
from app.routers import my_learning
from app.routers import google_auth

app = FastAPI(
    title="StackSyllab AI API",
    description="Personalized AI Learning Content Generator",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
    ],
    allow_headers=[
        "Authorization",
        "Content-Type",
    ],
)


app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(learning.router)
app.include_router(documents.router)
app.include_router(quizzes.router)
app.include_router(quiz_attempts.router)
app.include_router(performance.router)
app.include_router(dashboard.router)
app.include_router(my_learning.router)
app.include_router(google_auth.router)


@app.get("/")
def root():

    return {
        "message": "Welcome to StackSyllab AI API"
    }


@app.get("/api/health")
def health_check():

    return {
        "status": "healthy",
        "service": "StackSyllab AI Backend",
    }