import os
import sys
import threading
from pathlib import Path

import torch
import trimesh
import cv2
import numpy as np

from PIL import Image, ImageOps
from app.core.config import settings

ROOT = Path(__file__).resolve().parents[2]

sys.path.insert(0, str(ROOT / "external" / "TripoSR"))

from tsr.system import TSR
from tsr.utils import resize_foreground

_model = None
_lock = threading.Lock()


def load_model():
    global _model

    if _model is not None:
        return _model

    torch.set_num_threads(
        max(1, int(os.getenv("MORPHIX_CPU_THREADS", "2")))
    )

    print("[MorphiX CPU] Loading TripoSR", flush=True)

    model = TSR.from_pretrained(
        "stabilityai/TripoSR",
        config_name="config.yaml",
        weight_name="model.ckpt"
    )

    model.renderer.set_chunk_size(1024)
    model.to("cpu")
    model.eval()

    _model = model

    return _model


def generate_local_model(
    image_path,
    job_id,
    progress_callback=None
):

    def update(percent, message):
        print(
            f"[MorphiX CPU] {percent}% - {message}",
            flush=True
        )

        if progress_callback:
            progress_callback(percent, message)

    models_dir = Path(settings.storage_dir) / "models"
    models_dir.mkdir(parents=True, exist_ok=True)

    glb_path = models_dir / f"{job_id}.glb"
    obj_path = models_dir / f"{job_id}.obj"

    with _lock:

        update(10, "Preparing source image")

        image = ImageOps.exif_transpose(
            Image.open(image_path)
        ).convert("RGBA")

        image.thumbnail(
            (1024, 1024),
            Image.Resampling.LANCZOS
        )

        update(20, "Removing image background")

        rgb = np.asarray(image.convert("RGB"))

        mask = np.where(
            np.min(rgb, axis=2) < 235,
            255,
            0
        ).astype(np.uint8)

        kernel = np.ones((3, 3), dtype=np.uint8)

        mask = cv2.morphologyEx(
            mask,
            cv2.MORPH_CLOSE,
            kernel
        )

        mask = cv2.GaussianBlur(mask, (3, 3), 0)

        image = Image.fromarray(
            np.dstack((rgb, mask))
        ).convert("RGBA")

        image = resize_foreground(image, 0.85)

        background = Image.new(
            "RGBA",
            image.size,
            (128, 128, 128, 255)
        )

        image = Image.alpha_composite(
            background,
            image.convert("RGBA")
        ).convert("RGB")

        update(30, "Loading local reconstruction engine")

        model = load_model()

        update(45, "Reconstructing 3D geometry on CPU")

        with torch.inference_mode():

            scene_codes = model(
                [image],
                device="cpu"
            )

            update(65, "Extracting geometry and surface colours")

            meshes = model.extract_mesh(
                scene_codes,
                has_vertex_color=True,
                resolution=int(
                    os.getenv("MORPHIX_MESH_RESOLUTION", "128")
                )
            )

        if not meshes:
            raise RuntimeError("TripoSR returned no mesh")

        mesh = meshes[0]

        if len(mesh.vertices) < 100:
            raise RuntimeError("Insufficient reconstructed geometry")

        update(85, "Exporting reconstructed model")

        mesh.export(str(glb_path))
        mesh.export(str(obj_path))

        update(95, "Validating final model")

        scene = trimesh.load(
            str(glb_path),
            force="scene"
        )

        if not scene.geometry:
            raise RuntimeError("Invalid generated model")

        update(100, "Local generation completed")

    return {
        "obj_filename": obj_path.name,
        "glb_filename": glb_path.name,
        "obj_path": str(obj_path),
        "glb_path": str(glb_path),
        "engine": "TripoSR Local CPU"
    }
