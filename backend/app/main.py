from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.database import Base, engine
from app.db import models
from app.api.routes.health import router as health_router
from app.api.routes.upload import router as upload_router
from app.api.routes.jobs import router as jobs_router
from app.api.routes.auth import router as auth_router
from app.api.routes.scene_history import router as scene_history_router
from app.api.routes.crew import router as crew_router

# Create database tables.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.app_name,
    description="AI-powered 3D creation and collaboration platform",
    version=settings.app_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api", tags=["Health"])
app.include_router(upload_router, prefix="/api", tags=["Image Upload"])
app.include_router(jobs_router, prefix="/api", tags=["Generation Jobs"])
app.include_router(auth_router, prefix="/api", tags=["Authentication"])
app.include_router(
    scene_history_router,
    prefix="/api",
    tags=["Scene History"],
)
app.include_router(crew_router, prefix="/api", tags=["Crew Rooms"])


@app.get("/")
async def root():
    return {
        "message": f"Welcome to {settings.app_name}",
        "status": "running",
    }
