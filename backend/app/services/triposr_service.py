import os
import time
import shutil
import struct
import logging
import tempfile
import threading

from pathlib import Path

import httpx
import trimesh

from PIL import Image, ImageOps
from gradio_client import Client, handle_file

from app.core.config import settings


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("morphix.generation")
logger.setLevel(logging.INFO)

TRIPOSR_SPACE_URL = os.getenv(
    "TRIPOSR_SPACE_URL",
    "https://aleendg-3dgentriposr.hf.space"
)

MAX_RETRIES = 1
MAX_IMAGE_SIZE = 512
GENERATION_TIMEOUT = 60
MAX_MODEL_SIZE = 100 * 1024 * 1024

GENERATION_LOCK = threading.BoundedSemaphore(1)


# ==========================================
# IMAGE PREPROCESSING
# ==========================================

def prepare_image(image_path: Path, output_path: Path):

    with Image.open(image_path) as source:

        if source.width * source.height > 40_000_000:
            raise ValueError("Source image is too large.")

        image = ImageOps.exif_transpose(source)
        image = image.convert("RGBA")

        image.thumbnail(
            (MAX_IMAGE_SIZE, MAX_IMAGE_SIZE),
            Image.Resampling.LANCZOS
        )

        if image.width < 64 or image.height < 64:
            raise ValueError(
                "Source image resolution is too low."
            )

        alpha = image.getchannel("A")

        if alpha.getextrema()[0] < 255:

            bounds = alpha.getbbox()

            if bounds is None:
                raise ValueError(
                    "Source image is completely transparent."
                )

            image = image.crop(bounds)

        image.save(
            output_path,
            format="PNG",
            compress_level=1
        )

        logger.info(
            "Prepared image: %sx%s",
            image.width,
            image.height
        )

    return output_path


# ==========================================
# GRADIO CONNECTION
# ==========================================


def create_client(server_url: str, download_dir: Path):

    download_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    return Client(
        server_url,
        verbose=False,
        download_files=str(download_dir)
    )


def execute_prediction(client, *args, api_name):

    job = client.submit(
        *args,
        api_name=api_name
    )

    try:
        return job.result(
            timeout=GENERATION_TIMEOUT
        )

    except TimeoutError:

        job.cancel()

        raise RuntimeError(
            f"Generation service timed out at {api_name}."
        )


# ==========================================
# OUTPUT FILE EXTRACTION
# ==========================================

def collect_paths(value):

    paths = []

    if isinstance(value, (str, Path)):

        path = Path(value)

        if path.is_file():
            paths.append(path)

    elif isinstance(value, dict):

        for key in ("path", "name", "value"):

            if key in value:
                paths.extend(
                    collect_paths(value[key])
                )

    elif isinstance(value, (tuple, list)):

        for item in value:
            paths.extend(
                collect_paths(item)
            )

    return paths


def find_model_files(result):

    paths = collect_paths(result)

    obj_path = next(
        (
            path for path in paths
            if path.suffix.lower() == ".obj"
        ),
        None
    )

    glb_path = next(
        (
            path for path in paths
            if path.suffix.lower() == ".glb"
        ),
        None
    )

    return obj_path, glb_path


# ==========================================
# GLB VALIDATION
# ==========================================

def validate_glb(path: Path):

    if not path.is_file():
        raise FileNotFoundError(
            "Generated GLB was not received."
        )

    size = path.stat().st_size

    if size < 20:
        raise ValueError("Generated GLB is empty.")

    if size > MAX_MODEL_SIZE:
        raise ValueError("Generated GLB is too large.")

    with path.open("rb") as file:

        header = file.read(12)

        magic, version, length = struct.unpack(
            "<4sII",
            header
        )

        if magic != b"glTF":
            raise ValueError(
                "Invalid GLB file signature."
            )

        if version != 2:
            raise ValueError(
                "Unsupported GLB version."
            )

        if length != size:
            raise ValueError(
                "Incomplete GLB download."
            )

    scene = trimesh.load(
        str(path),
        file_type="glb",
        force="scene",
        process=False
    )

    meshes = [
        geometry
        for geometry in scene.geometry.values()
        if isinstance(geometry, trimesh.Trimesh)
    ]

    if not meshes:
        raise ValueError(
            "Generated model contains no mesh geometry."
        )

    vertices = sum(
        len(mesh.vertices)
        for mesh in meshes
    )

    faces = sum(
        len(mesh.faces)
        for mesh in meshes
    )

    if vertices < 4 or faces < 4:
        raise ValueError(
            "Generated model has insufficient geometry."
        )

    logger.info(
        "Validated model: %s vertices, %s faces",
        vertices,
        faces
    )

    return scene


# ==========================================
# OBJ VALIDATION
# ==========================================

def validate_obj(path: Path):

    if not path.is_file():
        raise FileNotFoundError(
            "Generated OBJ was not received."
        )

    if path.stat().st_size > MAX_MODEL_SIZE:
        raise ValueError("OBJ file is too large.")

    vertices = 0
    faces = 0

    with path.open(
        "r",
        encoding="utf-8",
        errors="ignore"
    ) as file:

        for line in file:

            line = line.lstrip()

            if line.startswith("v "):
                vertices += 1

            elif line.startswith("f "):
                faces += 1

    if vertices < 4 or faces < 4:
        raise ValueError(
            "OBJ contains insufficient geometry."
        )


# ==========================================
# MODEL FORMAT RECOVERY
# ==========================================

def recover_missing_formats(
    obj_path,
    glb_path,
    working_dir
):

    if obj_path is None and glb_path is None:

        raise RuntimeError(
            "Generation service returned no valid model files."
        )

    if glb_path is not None:

        scene = validate_glb(glb_path)

        if obj_path is None:

            obj_path = working_dir / "recovered.obj"

            mesh = scene.to_geometry()

            obj_data = trimesh.exchange.obj.export_obj(
                mesh,
                include_texture=False
            )

            obj_path.write_text(
                obj_data,
                encoding="utf-8"
            )

    elif obj_path is not None:

        validate_obj(obj_path)

        scene = trimesh.load(
            str(obj_path),
            force="scene"
        )

        glb_path = working_dir / "recovered.glb"

        scene.export(
            str(glb_path),
            file_type="glb"
        )

    validate_obj(obj_path)
    validate_glb(glb_path)

    return obj_path, glb_path


# ==========================================
# REMOTE MODEL GENERATION
# ==========================================

def generate_remote(
    server_url,
    prepared_image,
    working_dir
):

    client = create_client(
        server_url,
        working_dir / "downloads"
    )

    logger.info("Preprocessing source image")

    processed = execute_prediction(
        client,
        handle_file(str(prepared_image)),
        True,
        0.85,
        api_name="/preprocess"
    )

    processed_paths = collect_paths(processed)

    processed_image = next(
        (
            path for path in processed_paths
            if path.suffix.lower() in {
                ".png",
                ".jpg",
                ".jpeg",
                ".webp"
            }
        ),
        None
    )

    if processed_image is None:

        raise RuntimeError(
            "TripoSR preprocessing returned no image."
        )

    logger.info("Generating 3D geometry")

    result = execute_prediction(
        client,
        handle_file(str(processed_image)),
        api_name="/generate"
    )

    obj_path, glb_path = find_model_files(result)

    return recover_missing_formats(
        obj_path,
        glb_path,
        working_dir
    )


# ==========================================
# CONFIGURABLE SERVERS
# ==========================================

def get_generation_servers():

    servers = [TRIPOSR_SPACE_URL]

    fallback = os.getenv(
        "TRIPOSR_FALLBACK_URLS",
        ""
    )

    servers.extend(
        url.strip()
        for url in fallback.split(",")
        if url.strip()
    )

    return list(dict.fromkeys(servers))


# ==========================================
# SAVE GENERATED MODELS
# ==========================================

def save_models(
    obj_source,
    glb_source,
    models_dir,
    job_id
):

    obj_filename = f"{job_id}.obj"
    glb_filename = f"{job_id}.glb"

    obj_destination = models_dir / obj_filename
    glb_destination = models_dir / glb_filename

    obj_temp = models_dir / f"{job_id}.tmp.obj"
    glb_temp = models_dir / f"{job_id}.tmp.glb"

    try:

        shutil.copy2(
            obj_source,
            obj_temp
        )

        shutil.copy2(
            glb_source,
            glb_temp
        )

        validate_obj(obj_temp)
        validate_glb(glb_temp)

        obj_temp.replace(obj_destination)
        glb_temp.replace(glb_destination)

    finally:

        obj_temp.unlink(missing_ok=True)
        glb_temp.unlink(missing_ok=True)

    return {
        "obj_filename": obj_filename,
        "glb_filename": glb_filename,
        "obj_path": str(obj_destination),
        "glb_path": str(glb_destination),
    }


# ==========================================
# MAIN GENERATION PIPELINE
# ==========================================

def generate_3d_models(
    image_path: Path,
    job_id: str
) -> dict:

    image_path = Path(image_path)

    if not image_path.is_file():

        raise FileNotFoundError(
            f"Input image not found: {image_path}"
        )

    if (
        not job_id
        or Path(job_id).name != job_id
        or job_id in {".", ".."}
    ):
        raise ValueError("Invalid job identifier.")

    models_dir = (
        Path(settings.storage_dir) / "models"
    )

    models_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    errors = []

    acquired = GENERATION_LOCK.acquire(
        timeout=10
    )

    if not acquired:

        raise RuntimeError(
            "Generation queue is busy. Try again later."
        )

    try:

        with tempfile.TemporaryDirectory(
            prefix="morphix-generation-"
        ) as directory:

            working_dir = Path(directory)

            prepared_image = prepare_image(
                image_path,
                working_dir / "source.png"
            )

            for server in get_generation_servers():

                for attempt in range(
                    1,
                    MAX_RETRIES + 1
                ):

                    attempt_dir = (
                        working_dir /
                        f"attempt-{len(errors)}"
                    )

                    attempt_dir.mkdir(
                        parents=True,
                        exist_ok=True
                    )

                    try:

                        logger.info(
                            "Generation job %s: attempt %s/%s",
                            job_id,
                            attempt,
                            MAX_RETRIES
                        )

                        obj_path, glb_path = generate_remote(
                            server,
                            prepared_image,
                            attempt_dir
                        )

                        result = save_models(
                            obj_path,
                            glb_path,
                            models_dir,
                            job_id
                        )

                        logger.info(
                            "Generation completed: %s",
                            job_id
                        )

                        return result

                    except Exception as exc:

                        errors.append(
                            f"{type(exc).__name__}: {exc}"
                        )

                        logger.exception(
                            "Generation attempt failed"
                        )

                        if attempt < MAX_RETRIES:

                            delay = min(
                                20,
                                4 * (2 ** (attempt - 1))
                            )

                            time.sleep(delay)

    finally:

        GENERATION_LOCK.release()

    raise RuntimeError(
        "3D generation failed after automatic retries. "
        "The generation server may be unavailable. "
        f"Last error: {errors[-1] if errors else 'Unknown'}"
    )
