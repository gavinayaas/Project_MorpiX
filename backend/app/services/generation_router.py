from pathlib import Path

from app.services.hybrid_generation import (
    generate_hybrid_model,
)

from app.services.scene_builder import (
    generate_scene,
)


def generate_model(
    image_path,
    job_id,
    mode="auto",
    progress_callback=None,
    progress=None,
):

    callback = progress_callback or progress

    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(
            "Source image not found"
        )

    mode = str(mode or "auto").strip().lower()

    if mode not in {
        "auto",
        "fast",
        "quality",
        "scene",
    }:
        raise ValueError("Invalid generation mode")

    if mode == "scene":

        if callback:
            callback(10, "Detecting scene objects")

        return generate_scene(
            image_path,
            job_id,
        )

    return generate_hybrid_model(
        image_path=image_path,
        job_id=job_id,
        progress_callback=callback,
    )
