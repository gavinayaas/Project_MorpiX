
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile

from app.core.config import settings
from app.api.routes.auth import get_current_user
from app.db.models import User
from app.services.image_validator import validate_image

router = APIRouter()

UPLOAD_DIR = Path(settings.storage_dir) / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Temporary ownership tracking for uploaded images.
uploads = {}


@router.post("/upload")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    image_data = await validate_image(file)

    upload_id = str(uuid.uuid4())
    extension = {
        "PNG": ".png",
        "JPEG": ".jpg",
        "WEBP": ".webp",
    }[image_data["format"]]

    saved_filename = f"{upload_id}{extension}"
    saved_path = UPLOAD_DIR / saved_filename

    saved_path.write_bytes(image_data["content"])

    uploads[upload_id] = current_user.id

    return {
        "message": "Image uploaded and validated successfully",
        "upload_id": upload_id,
        "filename": image_data["filename"],
        "saved_filename": saved_filename,
        "format": image_data["format"],
        "size_bytes": image_data["size_bytes"],
        "width": image_data["width"],
        "height": image_data["height"],
        "status": "uploaded",
    }
