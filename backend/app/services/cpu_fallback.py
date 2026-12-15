import os
import shutil
import subprocess
import threading
import tempfile
from pathlib import Path

from app.core.config import settings

ROOT = Path(__file__).resolve().parents[2]

CPU_PYTHON = ROOT / ".venv-cpu" / "bin" / "python"
TRIPOSR = ROOT / "external" / "TripoSR"

_lock = threading.Lock()


def generate_cpu_fallback(
    image_path,
    job_id,
    progress_callback=None,
):

    def update(percent, message):
        print(
            f"[MorphiX CPU] {percent}% - {message}",
            flush=True
        )

        if progress_callback:
            progress_callback(percent, message)

    if not CPU_PYTHON.is_file():
        raise RuntimeError("CPU environment not installed")

    if not (TRIPOSR / "run.py").is_file():
        raise RuntimeError("TripoSR installation not found")

    image_path = Path(image_path).resolve()

    models_dir = (
        Path(settings.storage_dir) / "models"
    ).resolve()

    models_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    glb_path = models_dir / f"{job_id}.glb"
    obj_path = models_dir / f"{job_id}.obj"

    env = os.environ.copy()

    env["OMP_NUM_THREADS"] = "2"
    env["MKL_NUM_THREADS"] = "2"

    with _lock:
        with tempfile.TemporaryDirectory(
            prefix="morphix-cpu-"
        ) as directory:

            output = Path(directory)

            update(
                35,
                "Online engine unavailable. Starting local AI"
            )

            command = [
                str(CPU_PYTHON),
                str(TRIPOSR / "run.py"),
                str(image_path),
                "--device", "cpu",
                "--chunk-size", "1024",
                "--mc-resolution", "128",
                "--model-save-format", "glb",
                "--output-dir", str(output),
            ]

            update(
                45,
                "Reconstructing 3D model locally"
            )

            result = subprocess.run(
                command,
                cwd=str(TRIPOSR),
                env=env,
                capture_output=True,
                text=True,
                timeout=900,
            )

            print(result.stdout, flush=True)

            if result.returncode != 0:
                print(result.stderr, flush=True)
                raise RuntimeError(
                    "Local CPU reconstruction failed"
                )

            generated = output / "0" / "mesh.glb"

            if not generated.is_file():
                raise RuntimeError(
                    "TripoSR did not produce a GLB model"
                )

            update(85, "Validating and exporting model")

            temporary_obj = output / "mesh.obj"

            subprocess.run(
                [
                    str(CPU_PYTHON),
                    "-c",
                    """
import sys
import trimesh

scene = trimesh.load(sys.argv[1], force="scene")

if not scene.geometry:
    raise RuntimeError("Empty generated model")

mesh = trimesh.util.concatenate(
    scene.dump()
)

if len(mesh.vertices) < 100:
    raise RuntimeError("Insufficient geometry")

mesh.export(sys.argv[2])
""",
                    str(generated),
                    str(temporary_obj),
                ],
                check=True,
                env=env,
                timeout=120,
            )

            shutil.copy2(generated, glb_path)
            shutil.copy2(temporary_obj, obj_path)

            update(95, "Local model ready for storage")

    return {
        "glb_filename": glb_path.name,
        "obj_filename": obj_path.name,
        "glb_path": str(glb_path),
        "obj_path": str(obj_path),
        "engine": "TripoSR Local CPU",
        "warnings": [
            "Online generation unavailable. "
            "Generated using local CPU reconstruction."
        ],
    }
