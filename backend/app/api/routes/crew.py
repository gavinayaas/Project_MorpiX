import asyncio
import secrets
import json

from datetime import datetime, timezone
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter()
rooms = {}
lock = asyncio.Lock()


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def room_code():
    while True:
        code = secrets.token_hex(8).upper()
        if code not in rooms:
            return code


async def send(socket, data):
    try:
        await asyncio.wait_for(
            socket.send_json(data), timeout=3
        )
    except Exception:
        pass


async def broadcast(room, data):
    await asyncio.gather(*[
        send(member["socket"], data)
        for member in list(room["members"].values())
    ])


async def publish_state(room):
    await broadcast(room, {
        "type": "state",
        "room": {
            "code": room["code"],
            "name": room["name"],
            "host": room["host"],
            "created": room["created"],
            "members": [
                {
                    "id": member_id,
                    "name": member["name"],
                    "joined": member["joined"],
                    "role": (
                        "Host"
                        if member_id == room["host"]
                        else "Member"
                    )
                }
                for member_id, member
                in room["members"].items()
            ],
            "scene": room["scene"],
            "messages": room["messages"][-100:],
            "activity": room["activity"][-50:]
        }
    })


def activity(room, text):
    room["activity"].append({
        "id": secrets.token_hex(8),
        "text": text,
        "time": timestamp()
    })
    room["activity"] = room["activity"][-50:]


@router.websocket("/crew/ws")
async def crew_socket(socket: WebSocket):
    await socket.accept()

    member_id = secrets.token_hex(12)
    room = None
    name = "Designer"

    try:
        raw = await asyncio.wait_for(
            socket.receive_text(), timeout=20
        )

        if len(raw) > 8192:
            await socket.close(code=1009)
            return

        data = json.loads(raw)

        name = str(
            data.get("name", "Designer")
        ).strip()[:50] or "Designer"

        action = data.get("type")

        async with lock:
            if action == "create":
                if len(rooms) >= 200:
                    await send(socket, {
                        "type": "error",
                        "message": "Room capacity reached"
                    })
                    return

                code = room_code()

                room = {
                    "code": code,
                    "name": str(
                        data.get("roomName", "Creative Room")
                    ).strip()[:80] or "Creative Room",
                    "host": member_id,
                    "created": timestamp(),
                    "members": {},
                    "scene": [],
                    "messages": [],
                    "activity": []
                }

                rooms[code] = room

            elif action == "join":
                code = str(
                    data.get("code", "")
                ).strip().upper()

                room = rooms.get(code)

                if not room:
                    await send(socket, {
                        "type": "error",
                        "message": "Room not found"
                    })
                    return

                if len(room["members"]) >= 12:
                    await send(socket, {
                        "type": "error",
                        "message": "Room is full"
                    })
                    room = None
                    return

            else:
                await send(socket, {
                    "type": "error",
                    "message": "Invalid room action"
                })
                return

            room["members"][member_id] = {
                "name": name,
                "socket": socket,
                "joined": timestamp()
            }

            activity(room, f"{name} joined the room")

            await send(socket, {
                "type": "joined",
                "memberId": member_id
            })

            await publish_state(room)

        while True:
            raw = await socket.receive_text()

            if len(raw) > 8192:
                await socket.close(code=1009)
                break

            data = json.loads(raw)
            action = data.get("type")

            async with lock:
                if member_id not in room["members"]:
                    break

                if action == "leave":
                    break

                if action == "message":
                    message = str(
                        data.get("message", "")
                    ).strip()[:1000]

                    if message:
                        room["messages"].append({
                            "id": secrets.token_hex(8),
                            "senderId": member_id,
                            "sender": name,
                            "text": message,
                            "time": timestamp()
                        })

                        room["messages"] = room["messages"][-100:]
                        await publish_state(room)


                elif action == "shape_add":
                    shape = data.get("shape")

                    if shape not in [
                        "cube", "sphere", "cone",
                        "cylinder", "torus"
                    ]:
                        continue

                    if len(room["scene"]) >= 100:
                        continue

                    index = len(room["scene"])

                    room["scene"].append({
                        "id": secrets.token_hex(8),
                        "type": shape,
                        "color": "#d5bd8b",
                        "position": [
                            ((index % 5) - 2) * 1.7,
                            0.7,
                            (index // 5) * 1.7
                        ],
                        "rotation": [0, 0, 0],
                        "scale": 1,
                        "creator": name
                    })

                    activity(room, f"{name} created a {shape}")
                    await publish_state(room)

                elif action == "shape_update":
                    item = next(
                        (
                            item for item in room["scene"]
                            if item["id"] == data.get("id")
                        ),
                        None
                    )

                    if item is None:
                        continue

                    operation = data.get("operation")

                    if operation == "rotate":
                        item["rotation"][1] += 0.35

                    elif operation == "grow":
                        item["scale"] = min(
                            4, item["scale"] * 1.15
                        )

                    elif operation == "shrink":
                        item["scale"] = max(
                            0.2, item["scale"] / 1.15
                        )

                    elif operation == "left":
                        item["position"][0] -= 0.4

                    elif operation == "right":
                        item["position"][0] += 0.4

                    elif operation == "forward":
                        item["position"][2] -= 0.4

                    elif operation == "backward":
                        item["position"][2] += 0.4

                    elif operation == "color":
                        color = data.get("color", "")

                        if color in [
                            "#d5bd8b", "#e8e8e8",
                            "#777777", "#709bc9",
                            "#8dbba0", "#c86d75"
                        ]:
                            item["color"] = color

                    elif operation == "reset":
                        item["rotation"] = [0, 0, 0]
                        item["scale"] = 1

                    await publish_state(room)

                elif action == "shape_delete":
                    room["scene"] = [
                        item for item in room["scene"]
                        if item["id"] != data.get("id")
                    ]

                    activity(room, f"{name} removed an object")
                    await publish_state(room)

                elif action == "scene_clear":
                    if room["host"] != member_id:
                        continue

                    room["scene"] = []
                    activity(room, "Host cleared the scene")
                    await publish_state(room)

                elif action == "rename":
                    if room["host"] != member_id:
                        continue

                    new_name = str(
                        data.get("name", "")
                    ).strip()[:80]

                    if new_name:
                        room["name"] = new_name
                        activity(room, "Host renamed the room")
                        await publish_state(room)

                elif action == "remove":
                    if room["host"] != member_id:
                        continue

                    target = data.get("memberId")

                    if target == member_id:
                        continue

                    removed = room["members"].pop(
                        target, None
                    )

                    if removed:
                        activity(
                            room,
                            f'{removed["name"]} was removed'
                        )

                        await send(removed["socket"], {
                            "type": "removed",
                            "message": "You were removed by the host"
                        })

                        try:
                            await removed["socket"].close(
                                code=1008
                            )
                        except Exception:
                            pass

                        await publish_state(room)

                elif action == "close":
                    if room["host"] != member_id:
                        continue

                    await broadcast(room, {
                        "type": "closed",
                        "message": "The host closed this room"
                    })

                    for member in list(
                        room["members"].values()
                    ):
                        try:
                            await member["socket"].close()
                        except Exception:
                            pass

                    room["members"].clear()
                    rooms.pop(room["code"], None)
                    break

                elif action == "ping":
                    await send(socket, {"type": "pong"})

    except (
        WebSocketDisconnect,
        asyncio.TimeoutError,
        ValueError,
        RuntimeError,
        TypeError
    ):
        pass

    finally:
        async with lock:
            if room and member_id in room["members"]:
                room["members"].pop(member_id)

                activity(room, f"{name} left the room")

                if not room["members"]:
                    rooms.pop(room["code"], None)

                else:
                    if room["host"] == member_id:
                        room["host"] = next(
                            iter(room["members"])
                        )
                        activity(
                            room,
                            "Host ownership transferred"
                        )

                    await publish_state(room)

        try:
            await socket.close()
        except Exception:
            pass
