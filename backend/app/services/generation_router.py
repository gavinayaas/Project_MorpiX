import logging
import os
from pathlib import Path

from app.services.hybrid_generation import (
    generate_hybrid_model,
)

from app.services.advanced_generation import (
    generate_advanced_model,
)

from app.services.scene_builder import (
    generate_scene,
)

from app.services.cpu_fallback import (
    generate_cpu_fallback,
)

logger = logging.getLogger(__name__)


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

    mode = str(
        mode or "auto"
    ).strip().lower()

    if mode not in {
        "auto",
        "fast",
        "quality",
        "scene",
    }:
        raise ValueError(
            "Invalid generation mode"
        )

    if mode == "scene":
        if callback:
            callback(
                10,
                "Detecting scene objects"
            )

        return generate_scene(
            image_path,
            job_id,
        )

    if os.getenv("MORPHIX_CPU_ONLY") == "1":
        return generate_cpu_fallback(
            image_path=image_path,
            job_id=job_id,
            progress_callback=callback,
        )

    try:

        if mode in {"fast", "quality"}:
            return generate_advanced_model(
                image_path=image_path,
                job_id=job_id,
                mode=mode,
                progress_callback=callback,
            )

        return generate_hybrid_model(
            image_path=image_path,
            job_id=job_id,
            progress_callback=callback,
        )

    except Exception as online_error:

        logger.warning(
            "Online generation failed: %s",
            online_error,
        )

        if callback:
            callback(
                30,
                "Switching to local reconstruction"
            )

        try:
            return generate_cpu_fallback(
                image_path=image_path,
                job_id=job_id,
                progress_callback=callback,
            )

        except Exception as cpu_error:

            logger.exception(
                "Local CPU fallback failed"
            )

            raise RuntimeError(
                f"Online generation failed: {online_error}. "
                f"Local fallback failed: {cpu_error}"
            ) from cpu_error
