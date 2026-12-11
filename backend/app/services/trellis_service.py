from app.services.image_preprocessor import preprocess_image
import os
import inspect
import logging
import shutil
import secrets

from pathlib import Path
from tempfile import TemporaryDirectory

import trimesh
from dotenv import load_dotenv
from gradio_client import Client, handle_file
from app.core.config import settings

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

logger = logging.getLogger(__name__)

TRELLIS_SPACE = "trellis-community/TRELLIS"


def extract_path(result):
    if isinstance(result, dict):
        result = result["path"]

    path = Path(result)

    if not path.is_file():
        raise RuntimeError("Generated file not found.")

    return path


def generate_trellis_models(image_path, job_id):

    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(image_path)

    token = os.getenv("HF_TOKEN", "").strip()

    if not token:
        raise RuntimeError("HF_TOKEN missing.")

    parameters = inspect.signature(Client.__init__).parameters

    if "token" in parameters:
        options = {"token": token}
    elif "hf_token" in parameters:
        options = {"hf_token": token}
    else:
        raise RuntimeError("Unsupported authentication.")

    print("[MorphiX] Starting TRELLIS generation", flush=True)

    client = Client(TRELLIS_SPACE, **options)

    client.predict(api_name="/start_session")

    with TemporaryDirectory() as preprocess_dir:
        prepared_image = preprocess_image(
            image_path,
            Path(preprocess_dir) / "prepared.png"
        )

        processed = client.predict(
            handle_file(str(prepared_image)),
            api_name="/preprocess_image"
        )

        processed_path = extract_path(processed)

    print("[MorphiX] Generating high-quality model", flush=True)

    result = client.predict(
        image=handle_file(str(processed_path)),
        multiimages=[],
        seed=42,
        ss_guidance_strength=7.5,
        ss_sampling_steps=25,
        slat_guidance_strength=3.0,
        slat_sampling_steps=25,
        multiimage_algo="stochastic",
        mesh_simplify=0.50,
        texture_size=2048,
        api_name="/generate_and_extract_glb"
    )

    source = extract_path(result[2])

    models_dir = Path(settings.storage_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    glb = models_dir / f"{job_id}.glb"
    obj = models_dir / f"{job_id}.obj"

    with TemporaryDirectory(dir=models_dir) as temp:

        temp_glb = Path(temp) / "model.glb"
        temp_obj = Path(temp) / "model.obj"

        shutil.copy2(source, temp_glb)

        scene = trimesh.load(
            temp_glb,
            force="scene",
            process=False
        )

        mesh = scene.to_geometry()

        if not isinstance(mesh, trimesh.Trimesh):
            raise RuntimeError("Invalid mesh.")

        if len(mesh.vertices) == 0 or len(mesh.faces) == 0:
            raise RuntimeError("Empty mesh.")

        mesh.export(
            temp_obj,
            file_type="obj",
            include_texture=False
        )

        shutil.copy2(temp_glb, glb)
        shutil.copy2(temp_obj, obj)

    print(
        f"[MorphiX] TRELLIS SUCCESS | "
        f"Vertices: {len(mesh.vertices)} | "
        f"Faces: {len(mesh.faces)}",
        flush=True
    )

    return {
        "obj_filename": obj.name,
        "glb_filename": glb.name,
        "obj_path": str(obj),
        "glb_path": str(glb),
        "engine": "TRELLIS"
    }
