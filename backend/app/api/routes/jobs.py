
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.services.generation_router import generate_model
from app.api.routes.auth import get_current_user
from app.api.routes.upload import uploads
from app.db.models import User

router = APIRouter()

# Temporary in-memory job storage.
jobs = {}

UPLOAD_DIR = Path(settings.storage_dir) / "uploads"
MODELS_DIR = Path(settings.storage_dir) / "models"

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}


class CreateJobRequest(BaseModel):
    mode: Literal["auto", "fast", "quality", "scene"] = "fast"
    filename: str = Field(min_length=1, max_length=255)
    upload_id: str = Field(min_length=1, max_length=100)


class JobResponse(BaseModel):
    engine: str | None = None
    warnings: list[str] = Field(default_factory=list)
    job_id: str
    upload_id: str
    filename: str
    status: Literal["queued", "processing", "completed", "failed"]
    progress: int
    stage: str
    created_at: str
    glb_download_url: str | None = None
    obj_download_url: str | None = None
    error: str | None = None


def process_generation_job(
    job_id: str,
    image_path: Path,
    mode: str = "fast"
):
    """Run TripoSR generation in the background."""

    job = jobs.get(job_id)

    if job is None:
        return

    try:
        job.update({
            "status": "processing",
            "progress": 10,
            "stage": "Connecting to AI reconstruction engine",
        })

        job["progress"] = 30
        job["stage"] = "Preprocessing image"

        def update_progress(value, stage):
            job["progress"] = value
            job["stage"] = stage

        result = generate_model(
            image_path,
            job_id,
            mode=mode,
            progress=update_progress
        )

        job["engine"] = result.get("engine")
        job["warnings"] = result.get("warnings", [])

        job.update({
            "status": "completed",
            "progress": 100,
            "stage": f"3D model generated using {result.get('engine', 'AI')}",
            "glb_download_url": f"/api/jobs/{job_id}/download/glb",
            "obj_download_url": f"/api/jobs/{job_id}/download/obj",
            "error": None,
        })

    except Exception as exc:
        job.update({
            "status": "failed",
            "progress": 100,
            "stage": "3D model generation failed",
            "error": str(exc),
        })


@router.post(
    "/jobs",
    response_model=JobResponse,
    status_code=202,
)
async def create_job(
    request: CreateJobRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
):
    # Confirm that this upload belongs to the logged-in user.
    if uploads.get(request.upload_id) != current_user.id:
        raise HTTPException(
            status_code=404,
            detail="Uploaded image not found for this account.",
        )

    matching_files = [
        path
        for path in UPLOAD_DIR.glob(f"{request.upload_id}.*")
        if path.suffix.lower() in ALLOWED_EXTENSIONS
        and path.is_file()
    ]

    if not matching_files:
        raise HTTPException(
            status_code=404,
            detail="Uploaded image not found. Upload an image first.",
        )

    job_id = str(uuid.uuid4())

    job = {
        "job_id": job_id,
        "upload_id": request.upload_id,
        "filename": request.filename,
        "user_id": current_user.id,
        "status": "queued",
        "progress": 0,
        "stage": "Waiting for processing",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "glb_download_url": None,
        "obj_download_url": None,
        "error": None,
    }

    jobs[job_id] = job

    background_tasks.add_task(
        process_generation_job,
        job_id,
        matching_files[0],
        request.mode,
    )

    return job


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
):
    job = jobs.get(job_id)

    if job is None or job["user_id"] != current_user.id:
        raise HTTPException(
            status_code=404,
            detail="Generation job not found",
        )

    return job


@router.get("/jobs/{job_id}/download/{model_format}")
async def download_model(
    job_id: str,
    model_format: str,
    current_user: User = Depends(get_current_user),
):
    job = jobs.get(job_id)

    if job is None or job["user_id"] != current_user.id:
        raise HTTPException(
            status_code=404,
            detail="Generation job not found",
        )

    if job["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail="3D model generation is not completed yet.",
        )

    extensions = {
        "glb": ".glb",
        "obj": ".obj",
    }

    extension = extensions.get(model_format.lower())

    if extension is None:
        raise HTTPException(
            status_code=400,
            detail="Unsupported model format. Use glb or obj.",
        )

    model_path = MODELS_DIR / f"{job_id}{extension}"

    if not model_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Generated model file not found.",
        )

    return FileResponse(
        path=model_path,
        filename=f"{job_id}{extension}",
        media_type="application/octet-stream",
    )
