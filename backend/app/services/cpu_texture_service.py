from pathlib import Path

import numpy as np
import trimesh

from PIL import Image, ImageEnhance, ImageEnhance
from scipy.spatial import cKDTree


def project_texture(
    mesh_path,
    image_path,
    output_path,
    yaw=45,
    pitch=20,
):

    print("[MorphiX] Loading geometry", flush=True)

    scene = trimesh.load(
        str(mesh_path),
        force="scene",
        process=False,
    )

    mesh = scene.to_geometry()

    vertices = np.asarray(
        mesh.vertices,
        dtype=np.float64,
    )

    centered = vertices - mesh.bounds.mean(axis=0)

    yaw = np.radians(yaw)
    pitch = np.radians(pitch)

    ry = np.array([
        [np.cos(yaw), 0, np.sin(yaw)],
        [0, 1, 0],
        [-np.sin(yaw), 0, np.cos(yaw)],
    ])

    rx = np.array([
        [1, 0, 0],
        [0, np.cos(pitch), -np.sin(pitch)],
        [0, np.sin(pitch), np.cos(pitch)],
    ])

    rotation = rx @ ry

    projected = centered @ rotation.T

    print("[MorphiX] Processing source image", flush=True)

    image = Image.open(image_path).convert("RGB")

    image.thumbnail(
        (1536, 1536),
        Image.Resampling.LANCZOS,
    )

    image = ImageEnhance.Color(image).enhance(1.20)
    image = ImageEnhance.Contrast(image).enhance(1.12)
    image = ImageEnhance.Sharpness(image).enhance(1.25)

    pixels = np.asarray(image)

    mask = np.min(pixels, axis=2) < 235

    rows, cols = np.where(mask)

    if not len(rows):
        raise RuntimeError("No foreground detected")

    xmin, xmax = cols.min(), cols.max()
    ymin, ymax = rows.min(), rows.max()

    xy = projected[:, :2].copy()

    xy -= xy.min(axis=0)

    xy /= np.maximum(
        xy.max(axis=0),
        1e-8,
    )

    px = xmin + xy[:, 0] * (xmax - xmin)
    py = ymax - xy[:, 1] * (ymax - ymin)

    coordinates = np.column_stack([py, px])

    foreground = np.column_stack([rows, cols])

    tree = cKDTree(foreground)

    distances, indices = tree.query(coordinates)

    sampled = foreground[indices]

    colors = pixels[
        sampled[:, 0],
        sampled[:, 1],
    ].copy()

    normals = np.asarray(mesh.vertex_normals)

    rotated_normals = normals @ rotation.T

    visible = (
        (rotated_normals[:, 2] > 0.1)
        & (distances < 15)
    )

    if visible.sum() < 100:
        raise RuntimeError(
            "Insufficient visible surface samples"
        )

    print("[MorphiX] Filling unseen surfaces", flush=True)

    surface_tree = cKDTree(vertices[visible])

    _, nearest = surface_tree.query(
        vertices[~visible]
    )

    colors[~visible] = colors[visible][nearest]

    # Convert image sRGB colours into linear RGB
    srgb = colors.astype(np.float32) / 255.0

    linear = np.where(
        srgb <= 0.04045,
        srgb / 12.92,
        ((srgb + 0.055) / 1.055) ** 2.4,
    )

    colors = np.round(
        np.clip(linear, 0, 1) * 255
    ).astype(np.uint8)

    rgba = np.column_stack([
        colors,
        np.full(len(colors), 255, dtype=np.uint8),
    ]).astype(np.uint8)

    mesh.visual = trimesh.visual.ColorVisuals(
        mesh=mesh,
        vertex_colors=rgba,
    )

    output_path = Path(output_path)

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    mesh.export(str(output_path))

    print("[MorphiX] Export completed", flush=True)
    print("Vertices:", len(mesh.vertices))
    print("Faces:", len(mesh.faces))
    print("Output:", output_path)

    return output_path
