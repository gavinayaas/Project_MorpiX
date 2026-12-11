from app.services.trellis_service import generate_trellis_models

from app.services.triposr_service import (
    generate_3d_models as generate_triposr_models
)


def generate_3d_models(image_path, job_id):

    try:
        return generate_trellis_models(image_path, job_id)

    except Exception as error:

        print(
            f"[MorphiX] TRELLIS unavailable: {type(error).__name__}",
            flush=True
        )

        print(
            "[MorphiX] Switching to TripoSR fallback",
            flush=True
        )

        result = generate_triposr_models(image_path, job_id)

        result["engine"] = "TripoSR"

        return result
