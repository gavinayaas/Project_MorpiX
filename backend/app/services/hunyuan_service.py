import os
import shutil
import tempfile
from pathlib import Path

import httpx
import trimesh

from app.core.config import settings


def quality_engine_available():
    return bool(
        os.getenv("HUNYUAN_API_URL", "").strip()
    )


def generate_quality_model(image_path, job_id):

    endpoint = os.getenv(
        "HUNYUAN_API_URL",
        ""
    ).strip()

    token = os.getenv(
        "HUNYUAN_API_TOKEN",
        ""
    ).strip()

    if not endpoint:
        raise RuntimeError(
            "High Quality mode requires a configured "
            "Hunyuan3D GPU endpoint."
        )

    headers = {}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    models_dir = Path(settings.storage_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    glb_path = models_dir / f"{job_id}.glb"
    obj_path = models_dir / f"{job_id}.obj"

    with tempfile.TemporaryDirectory() as directory:

        temporary = Path(directory) / "model.glb"

        with open(image_path, "rb") as image:

            with httpx.Client(
                timeout=httpx.Timeout(
                    300,
                    connect=15
                )
            ) as client:

                with client.stream(
                    "POST",
                    endpoint,
                    headers=headers,
                    files={
                        "file": (
                            Path(image_path).name,
                            image,
                            "application/octet-stream"
                        )
                    }
                ) as response:

                    response.raise_for_status()

                    total = 0

                    with temporary.open("wb") as output:

                        for chunk in response.iter_bytes():

                            total += len(chunk)

                            if total > 100 * 1024 * 1024:
                                raise RuntimeError(
                                    "Generated model exceeds size limit"
                                )

                            output.write(chunk)

        with temporary.open("rb") as file:

            if file.read(4) != b"glTF":
                raise RuntimeError(
                    "GPU endpoint returned an invalid GLB"
                )

        scene = trimesh.load(
            str(temporary),
            force="scene",
            file_type="glb"
        )

        if not scene.geometry:
            raise RuntimeError(
                "Generated scene contains no geometry"
            )

        scene.export(
            str(obj_path),
            file_type="obj"
        )

        shutil.copy2(temporary, glb_path)

    return {
        "glb_filename": glb_path.name,
        "obj_filename": obj_path.name,
        "glb_path": str(glb_path),
        "obj_path": str(obj_path)
    }
