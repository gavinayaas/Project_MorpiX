from io import BytesIO

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.config import settings


ALLOWED_FORMATS = {
    "PNG": "image/png",
    "JPEG": "image/jpeg",
    "WEBP": "image/webp",
}

MAX_FILE_SIZE = settings.max_upload_size_mb * 1024 * 1024


async def validate_image(file: UploadFile) -> dict:
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Image filename is missing.",
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds the {settings.max_upload_size_mb} MB limit.",
        )

    try:
        with Image.open(BytesIO(content)) as image:
            image_format = image.format

            if image_format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=415,
                    detail="Only PNG, JPG, JPEG and WEBP images are supported.",
                )

            image.verify()

        with Image.open(BytesIO(content)) as image:
            width, height = image.size

    except UnidentifiedImageError:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is not a valid image.",
        )
    except OSError:
        raise HTTPException(
            status_code=400,
            detail="Image file is corrupted or cannot be read.",
        )

    return {
        "filename": file.filename,
        "format": image_format,
        "content_type": ALLOWED_FORMATS[image_format],
        "size_bytes": len(content),
        "width": width,
        "height": height,
        "content": content,
    }
