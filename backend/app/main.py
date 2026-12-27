from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="StackSyllab AI API",
    description="Personalized AI Learning Content Generator",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Welcome to StackSyllab AI API"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "StackSyllab AI Backend"
    }