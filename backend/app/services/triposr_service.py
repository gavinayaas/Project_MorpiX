import shutil
from pathlib import Path

from gradio_client import Client, handle_file

from app.core.config import settings


TRIPOSR_SPACE_URL = "https://aleendg-3dgentriposr.hf.space"


def generate_3d_models(image_path: Path, job_id: str) -> dict:
    """
    Generate OBJ and GLB models using the public Hugging Face TripoSR Space.
    """

    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(f"Input image not found: {image_path}")

    models_dir = Path(settings.storage_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    client = Client(TRIPOSR_SPACE_URL)

    # Step 1: Preprocess the uploaded image
    processed_image = client.predict(
        handle_file(str(image_path)),
        True,
        0.85,
        api_name="/preprocess",
    )

    if not processed_image:
        raise RuntimeError("Image preprocessing failed.")

    # Step 2: Generate OBJ and GLB models
    generated_models = client.predict(
        handle_file(processed_image),
        api_name="/generate",
    )

    if not generated_models or len(generated_models) != 2:
        raise RuntimeError("TripoSR did not return both model files.")

    obj_source = Path(generated_models[0])
    glb_source = Path(generated_models[1])

    if not obj_source.is_file():
        raise FileNotFoundError("Generated OBJ file was not received.")

    if not glb_source.is_file():
        raise FileNotFoundError("Generated GLB file was not received.")

    # Step 3: Save models inside MorphiX
    obj_filename = f"{job_id}.obj"
    glb_filename = f"{job_id}.glb"

    obj_destination = models_dir / obj_filename
    glb_destination = models_dir / glb_filename

    shutil.copy2(obj_source, obj_destination)
    shutil.copy2(glb_source, glb_destination)

    return {
        "obj_filename": obj_filename,
        "glb_filename": glb_filename,
        "obj_path": str(obj_destination),
        "glb_path": str(glb_destination),
    }
