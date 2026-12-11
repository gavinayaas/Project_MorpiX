import json
import struct
from pathlib import Path

JSON_CHUNK = 0x4E4F534A


def refine_glb_materials(
    source_path,
    destination_path,
    metallic=0.15,
    roughness=0.85,
):

    source_path = Path(source_path)
    destination_path = Path(destination_path)

    raw = source_path.read_bytes()

    magic, version, length = struct.unpack_from(
        "<4sII", raw, 0
    )

    if magic != b"glTF" or version != 2:
        raise RuntimeError("Invalid GLB format")

    if length != len(raw):
        raise RuntimeError("Incomplete GLB file")

    chunks = []
    offset = 12

    while offset < len(raw):

        size, kind = struct.unpack_from(
            "<II", raw, offset
        )

        offset += 8

        data = raw[offset:offset + size]

        offset += size

        if kind == JSON_CHUNK:

            document = json.loads(data)

            materials = document.setdefault(
                "materials", []
            )

            print(
                "[MorphiX] Original materials:",
                len(materials),
                flush=True,
            )

            default_material = None

            for mesh in document.get("meshes", []):

                for primitive in mesh.get("primitives", []):

                    if "material" not in primitive:

                        if default_material is None:

                            default_material = len(materials)

                            materials.append({
                                "name": "MorphiX Balanced Surface",
                                "pbrMetallicRoughness": {
                                    "baseColorFactor": [
                                        1.0, 1.0, 1.0, 1.0
                                    ],
                                    "metallicFactor": metallic,
                                    "roughnessFactor": roughness,
                                },
                                "alphaMode": "OPAQUE",
                            })

                        primitive["material"] = default_material

                    attributes = primitive.get(
                        "attributes", {}
                    )

                    print(
                        "[MorphiX] Vertex colours:",
                        "COLOR_0" in attributes,
                        flush=True,
                    )

            for material in materials:

                pbr = material.setdefault(
                    "pbrMetallicRoughness", {}
                )

                pbr["metallicFactor"] = float(metallic)

                pbr["roughnessFactor"] = float(roughness)

                pbr.pop(
                    "metallicRoughnessTexture",
                    None
                )

            print(
                "[MorphiX] Refined materials:",
                len(materials),
                flush=True,
            )

            data = json.dumps(
                document,
                separators=(",", ":"),
            ).encode("utf-8")

            data += b" " * ((-len(data)) % 4)

        chunks.append(
            struct.pack("<II", len(data), kind) + data
        )

    body = b"".join(chunks)

    header = struct.pack(
        "<4sII",
        b"glTF",
        2,
        len(body) + 12,
    )

    destination_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    destination_path.write_bytes(header + body)

    return destination_path
