import asyncio
import json
import os
import websockets


BACKEND = "ws://127.0.0.1:8000/api/crew/ws"
FRONTEND = "ws://127.0.0.1:5173/api/crew/ws"

PUBLIC_URL = os.getenv("CREW_PUBLIC_WS_URL", FRONTEND)


async def receive_type(socket, expected):
    while True:
        raw = await asyncio.wait_for(socket.recv(), timeout=10)
        data = json.loads(raw)

        if data.get("type") == "error":
            raise RuntimeError(str(data))

        if data.get("type") == expected:
            return data


async def check_connection(url, label):
    try:
        async with websockets.connect(
            url,
            open_timeout=10
        ):
            print(f"PASS: {label}")
            return True

    except Exception as error:
        print(f"FAIL: {label}: {error}")
        return False


async def check_room_joining():
    try:
        async with websockets.connect(
            PUBLIC_URL,
            open_timeout=10
        ) as host:

            await host.send(json.dumps({
                "type": "create",
                "name": "Test Host",
                "roomName": "MorphiX Connection Test"
            }))

            await receive_type(host, "joined")

            state = await receive_type(host, "state")
            room = state.get("room", state)
            code = room.get("code")

            if not code:
                raise RuntimeError(
                    f"Room code not found: {state}"
                )

            print("PASS: Room created")
            print("Room code:", code)

            async with websockets.connect(
                PUBLIC_URL,
                open_timeout=10
            ) as member:

                await member.send(json.dumps({
                    "type": "join",
                    "name": "Test Member",
                    "code": code
                }))

                await receive_type(member, "joined")

                state = await receive_type(member, "state")
                room = state.get("room", state)

                members = room.get("members", [])

                if len(members) < 2:
                    raise RuntimeError(
                        f"Expected two members: {state}"
                    )

                print("PASS: Second member joined")
                print("PASS: Shared room synchronization")
                print("Connected members:", len(members))

                return True

    except Exception as error:
        print("FAIL: Room joining:", error)
        return False


async def main():
    print("\nMORPHIX CREW ROOM CONNECTION TEST\n")

    backend = await check_connection(
        BACKEND,
        "Backend WebSocket connection"
    )

    frontend = await check_connection(
        FRONTEND,
        "Frontend WebSocket connection"
    )

    public = await check_connection(
        PUBLIC_URL,
        "Shared WebSocket connection"
    )

    joining = False

    if public:
        joining = await check_room_joining()

    print("\n========== FINAL RESULTS ==========")

    results = {
        "Backend WebSocket": backend,
        "Frontend WebSocket": frontend,
        "Shared WebSocket": public,
        "Room joining": joining
    }

    for name, result in results.items():
        print(f"{name}: {'PASS' if result else 'FAIL'}")

    if not all(results.values()):
        raise SystemExit(1)


asyncio.run(main())
