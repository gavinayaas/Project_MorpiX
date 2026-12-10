from pathlib import Path
from functools import lru_cache
from threading import Lock

from PIL import Image, ImageOps
from rembg import remove, new_session

import logging

logger = logging.getLogger(__name__)
processing_lock = Lock()


@lru_cache(maxsize=1)
def get_session():
    return new_session(
        "isnet-general-use",
        providers=["CPUExecutionProvider"]
    )


def preprocess_image(image_path, output_path):

    image_path = Path(image_path)
    output_path = Path(output_path)

    with Image.open(image_path) as source:
        image = ImageOps.exif_transpose(source).convert("RGBA")

    image.thumbnail(
        (2048, 2048),
        Image.Resampling.LANCZOS
    )

    print("[MorphiX] Analysing uploaded image", flush=True)

    alpha_min, alpha_max = image.getchannel("A").getextrema()

    if alpha_min == 0 and alpha_max == 255:
        isolated = image
    else:
        print("[MorphiX] Removing background", flush=True)

        with processing_lock:
            isolated = remove(
                image.convert("RGB"),
                session=get_session(),
                alpha_matting=False
            ).convert("RGBA")

    alpha = isolated.getchannel("A")

    mask = alpha.point(
        lambda value: 255 if value > 32 else 0
    )

    bounds = mask.getbbox()

    if bounds is None:
        raise RuntimeError(
            "No clear foreground object detected."
        )

    isolated = isolated.crop(bounds)

    if min(isolated.size) < 32:
        raise RuntimeError(
            "Detected foreground object is too small."
        )

    isolated.thumbnail(
        (870, 870),
        Image.Resampling.LANCZOS
    )

    canvas = Image.new(
        "RGBA",
        (1024, 1024),
        (0, 0, 0, 0)
    )

    x = (1024 - isolated.width) // 2
    y = (1024 - isolated.height) // 2

    canvas.alpha_composite(isolated, (x, y))

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    canvas.save(output_path, format="PNG")

    print(
        "[MorphiX] Image preprocessing completed",
        flush=True
    )

    return output_path
