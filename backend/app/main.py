"""
HealthTrack FastAPI Application
"""
import os
from fastapi import FastAPI, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from app.database import init_db, get_db, test_db_connection
from app.routers import symptoms, analytics, auth
from app.schemas import HealthResponse
from app.crud import check_database_health

load_dotenv()

app = FastAPI(
    title=os.getenv("APP_NAME", "HealthTrack"),
    version=os.getenv("APP_VERSION", "1.0.0"),
    description="Healthcare symptom tracking API with user authentication",
    docs_url="/docs",
    redoc_url="/redoc"
)

cors_origins_str = os.getenv("CORS_ORIGINS", "http://localhost:5173")
cors_origins = [origin.strip() for origin in cors_origins_str.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(symptoms.router)
app.include_router(analytics.router)


@app.on_event("startup")
async def startup_event():
    """
    Initialize database on application startup.
    """
    print("Initializing database...")
    try:
        init_db()
        if test_db_connection():
            print("Database connection successful")
        else:
            print("Warning: Database connection test failed")
    except Exception as e:
        print(f"Error during startup: {e}")
        raise


@app.get("/api/health", response_model=HealthResponse, tags=["health"])
def health_check(db: Session = Depends(get_db)):
    """
    Health check endpoint.
    """
    db_healthy = check_database_health(db)
    
    if db_healthy:
        return HealthResponse(
            status="healthy",
            database="connected",
            message="Application is running and database is accessible"
        )
    else:
        return HealthResponse(
            status="degraded",
            database="disconnected",
            message="Application is running but database is not accessible"
        )


@app.get("/", tags=["root"])
def root():
    """
    Root endpoint.
    """
    return {
        "message": "Welcome to HealthTrack API",
        "version": os.getenv("APP_VERSION", "1.0.0"),
        "docs": "/docs",
        "health": "/api/health",
        "authentication": "Required - Register at /api/auth/register, Login at /api/auth/login"
    }
