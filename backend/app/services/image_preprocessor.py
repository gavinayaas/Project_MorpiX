from pathlib import Path
from PIL import Image, ImageOps
from functools import lru_cache


@lru_cache(maxsize=1)
def get_session():
    from rembg import new_session
    return new_session("u2net")


def prepare_image(
    image_path,
    output_path,
    resolution=1024,
    remove_background=True,
):
    image = Image.open(image_path)
    image = ImageOps.exif_transpose(image)
    image = image.convert("RGBA")

    if remove_background:
        from rembg import remove

        image = remove(
            image,
            session=get_session(),
        ).convert("RGBA")

    bounds = image.getchannel("A").getbbox()

    if not bounds:
        raise RuntimeError(
            "No visible object detected."
        )

    image = image.crop(bounds)

    target = int(resolution * 0.85)

    image.thumbnail(
        (target, target),
        Image.Resampling.LANCZOS,
    )

    canvas = Image.new(
        "RGBA",
        (resolution, resolution),
        (0, 0, 0, 0),
    )

    x = (resolution - image.width) // 2
    y = (resolution - image.height) // 2

    canvas.paste(image, (x, y))

    output_path = Path(output_path)
    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    canvas.save(output_path, "PNG")

    return output_path


def preprocess_image(image_path, output_path):
    return prepare_image(
        image_path,
        output_path,
        resolution=1024,
        remove_background=True,
    )
