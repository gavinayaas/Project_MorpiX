import os
from pathlib import Path

from app.services.material_refinement import (
    refine_glb_materials,
)


def refine_generated_model(source, destination):

    source = Path(source)
    destination = Path(destination)

    profile = os.getenv(
        "MORPHIX_MATERIAL_PROFILE",
        "balanced"
    ).lower()

    profiles = {

        "balanced": {
            "metallic": 0.15,
            "roughness": 0.85,
        },

        "realistic": {
            "metallic": 0.25,
            "roughness": 0.65,
        },

        "matte": {
            "metallic": 0.0,
            "roughness": 0.95,
        },

        "glossy": {
            "metallic": 0.30,
            "roughness": 0.35,
        },
    }

    if profile == "original":

        import shutil

        shutil.copy2(source, destination)

        return destination

    settings = profiles.get(
        profile,
        profiles["balanced"],
    )

    print(
        f"[MorphiX] Material profile: {profile}",
        flush=True,
    )

    return refine_glb_materials(
        source_path=source,
        destination_path=destination,
        **settings,
    )
