from pathlib import Path
import trimesh
from trimesh.visual.material import PBRMaterial


def apply_silver_material(input_path, output_path):
    scene = trimesh.load(str(input_path), force="scene")

    for mesh in scene.geometry.values():
        if isinstance(mesh, trimesh.Trimesh):
            mesh.visual = trimesh.visual.TextureVisuals(
                material=PBRMaterial(
                    name="Silver",
                    baseColorFactor=[0.75, 0.77, 0.80, 1.0],
                    metallicFactor=0.65,
                    roughnessFactor=0.35,
                )
            )

    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    scene.export(str(output))

    return str(output)
