from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database.database import engine, Base
from backend.api import auth, interview

# Initialize SQLite database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Interview Coach API",
    description="Backend API for local AI mock interview preparation platform powered by DeepSeek-R1.",
    version="1.0.0"
)

# CORS configuration
origins = [
    "http://localhost:5173", # Default Vite local dev server port
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api", tags=["authentication"])
app.include_router(interview.router, prefix="/api", tags=["interview"])

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "AI Interview Coach API is running successfully.",
        "version": "1.0.0"
    }
