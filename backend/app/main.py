
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes.health import router as health_router
from app.api.routes.upload import router as upload_router
from app.api.routes.jobs import router as jobs_router

app = FastAPI(
    title=settings.app_name,
    description="AI-powered 3D creation and collaboration platform",
    version=settings.app_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health API
app.include_router(
    health_router,
    prefix="/api",
    tags=["Health"],
)

# Image upload API
app.include_router(
    upload_router,
    prefix="/api",
    tags=["Image Upload"],
)

# 3D generation job API
app.include_router(
    jobs_router,
    prefix="/api",
    tags=["Generation Jobs"],
)


@app.get("/")
async def root():
    return {
        "message": f"Welcome to {settings.app_name}",
        "status": "running",
    }


# Crew Rooms WebSocket API
from app.api.routes.crew import router as crew_router

app.include_router(
    crew_router,
    prefix="/api",
    tags=["Crew Rooms"],
)
