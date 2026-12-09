import asyncio
from io import BytesIO

import pytest
from fastapi import HTTPException, UploadFile
from PIL import Image

from app.services.image_validator import validate_image


def create_test_image():
    buffer = BytesIO()
    Image.new("RGB", (100, 100), color="blue").save(buffer, format="PNG")
    buffer.seek(0)
    return buffer.getvalue()


def test_valid_png_image():
    image_data = create_test_image()
    upload = UploadFile(
        filename="sample.png",
        file=BytesIO(image_data),
    )

    result = asyncio.run(validate_image(upload))

    assert result["format"] == "PNG"
    assert result["width"] == 100
    assert result["height"] == 100
    assert result["size_bytes"] == len(image_data)


def test_invalid_file_rejected():
    upload = UploadFile(
        filename="fake.png",
        file=BytesIO(b"This is not an image"),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(validate_image(upload))

    assert error.value.status_code == 400


def test_empty_file_rejected():
    upload = UploadFile(
        filename="empty.png",
        file=BytesIO(b""),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(validate_image(upload))

    assert error.value.status_code == 400


def test_unsupported_file_rejected():
    upload = UploadFile(
        filename="document.txt",
        file=BytesIO(b"This is a text file"),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(validate_image(upload))

    assert error.value.status_code == 400


def test_oversized_file_rejected():
    oversized_data = b"x" * (10 * 1024 * 1024 + 1)

    upload = UploadFile(
        filename="large.png",
        file=BytesIO(oversized_data),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(validate_image(upload))

    assert error.value.status_code == 413
