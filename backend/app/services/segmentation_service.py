import logging
import threading
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

logger = logging.getLogger("morphix.segmentation")

_model = None
_model_lock = threading.Lock()

MAX_OBJECTS = 4
MIN_AREA_RATIO = 0.025


def get_model():
    global _model

    with _model_lock:
        if _model is None:
            from ultralytics import SAM

            logger.info("Loading SAM segmentation model")

            _model = SAM("mobile_sam.pt")

    return _model


def intersection_over_union(a, b):
    intersection = np.logical_and(a, b).sum()
    union = np.logical_or(a, b).sum()

    return intersection / max(union, 1)


def segment_image(image_path, output_dir):

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(image_path) as source:
        image = ImageOps.exif_transpose(source)
        image = image.convert("RGB")

    image.thumbnail(
        (640, 640),
        Image.Resampling.LANCZOS
    )

    width, height = image.size
    pixels = np.array(image)

    source_path = output_dir / "segmentation-source.png"
    image.save(source_path)

    model = get_model()

    logger.info("Detecting objects in source image")

    with _model_lock:
        results = model.predict(
            source=str(source_path),
            device="cpu",
            imgsz=640,
            verbose=False
        )

    candidates = []

    for result in results:

        if result.masks is None:
            continue

        for mask in result.masks.data.cpu().numpy():

            mask_image = Image.fromarray(
                (mask > 0.5).astype(np.uint8) * 255
            )

            mask_image = mask_image.resize(
                (width, height),
                Image.Resampling.NEAREST
            )

            binary = np.array(mask_image) > 127

            area = int(binary.sum())
            ratio = area / (width * height)

            if ratio < MIN_AREA_RATIO or ratio > 0.65:
                continue

            ys, xs = np.where(binary)

            if not len(xs):
                continue

            x1 = int(xs.min())
            x2 = int(xs.max()) + 1
            y1 = int(ys.min())
            y2 = int(ys.max()) + 1

            if x2 - x1 < 35 or y2 - y1 < 35:
                continue

            candidates.append({
                "mask": binary,
                "area": area,
                "bbox": [x1, y1, x2, y2]
            })

    candidates.sort(
        key=lambda item: item["area"],
        reverse=True
    )

    selected = []

    for candidate in candidates:

        if any(
            intersection_over_union(
                candidate["mask"],
                existing["mask"]
            ) > 0.45
            for existing in selected
        ):
            continue

        selected.append(candidate)

        if len(selected) >= MAX_OBJECTS:
            break

    objects = []

    for index, item in enumerate(selected):

        x1, y1, x2, y2 = item["bbox"]

        rgba = np.zeros(
            (height, width, 4),
            dtype=np.uint8
        )

        rgba[:, :, :3] = pixels
        rgba[:, :, 3] = (
            item["mask"].astype(np.uint8) * 255
        )

        cropped = Image.fromarray(rgba).crop(
            (x1, y1, x2, y2)
        )

        side = max(cropped.size)
        canvas_size = max(
            int(side * 1.20),
            side + 2
        )

        canvas = Image.new(
            "RGBA",
            (canvas_size, canvas_size),
            (255, 255, 255, 0)
        )

        canvas.paste(
            cropped,
            (
                (canvas_size - cropped.width) // 2,
                (canvas_size - cropped.height) // 2
            )
        )

        canvas.thumbnail(
            (768, 768),
            Image.Resampling.LANCZOS
        )

        path = output_dir / f"object-{index}.png"
        canvas.save(path)

        objects.append({
            "id": index,
            "path": str(path),
            "bbox": item["bbox"],
            "center_x": ((x1 + x2) / 2) / width,
            "center_y": ((y1 + y2) / 2) / height,
            "relative_width": (x2 - x1) / width,
            "relative_height": (y2 - y1) / height
        })

    objects.sort(
        key=lambda item: item["center_x"]
    )

    logger.info(
        "Segmentation detected %s candidate objects",
        len(objects)
    )

    return objects
