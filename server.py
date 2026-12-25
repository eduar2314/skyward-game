import asyncio
import base64
import hashlib
import json
import mimetypes
import os
import random
import struct
import time
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent
LEADERBOARD_FILE = ROOT / "leaderboard.json"
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
MAX_PLAYERS_PER_ROOM = 8
VALID_MODES = ("free", "survival", "hardcore", "lava", "water", "boss", "darkness", "storm", "elimination")

# Estado en memoria del servidor multijugador
ROOMS = {}       # code -> { "clients": { client_id: client_dict }, "created": ts, "mode": str }
CLIENTS = {}     # client_id -> client_dict
NEXT_CLIENT_ID = 1


def load_leaderboard():
    if LEADERBOARD_FILE.exists():
        try:
            data = json.loads(LEADERBOARD_FILE.read_text(encoding="utf-8"))
            if isinstance(data, list):
                return data[:50]
        except Exception:
            pass
    return []


def save_leaderboard(entries):
    try:
        LEADERBOARD_FILE.write_text(json.dumps(entries[:50], ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass


ONLINE_LEADERBOARD = load_leaderboard()


def submit_online_score(payload):
    name = str(payload.get("name", "")).strip()[:14]
    meters = int(payload.get("meters", 0) or 0)
    stars = int(payload.get("stars", 0) or 0)
    falls = int(payload.get("falls", 0) or 0)
    run_time = float(payload.get("time", 0) or 0)
    skin = str(payload.get("skin", "classic"))[:20]

    if not name or meters < 5:
        return False

    key = name.lower()
    existing = next((e for e in ONLINE_LEADERBOARD if e.get("name", "").lower() == key), None)
    changed = False
    if existing:
        if meters > existing["meters"] or (meters == existing["meters"] and stars > existing.get("stars", 0)):
            existing["name"] = name
            existing["meters"] = meters
            existing["stars"] = stars
            existing["falls"] = falls
            existing["time"] = round(run_time, 1)
            existing["skin"] = skin
            changed = True
    else:
        ONLINE_LEADERBOARD.append({
            "name": name,
            "meters": meters,
            "stars": stars,
            "falls": falls,
            "time": round(run_time, 1),
            "skin": skin,
            "online": True,
        })
        changed = True

    if changed:
        ONLINE_LEADERBOARD.sort(key=lambda e: (-e["meters"], -e.get("stars", 0), e.get("falls", 0)))
        del ONLINE_LEADERBOARD[50:]
        save_leaderboard(ONLINE_LEADERBOARD)
    return changed


def gen_room_code():
    for _ in range(40):
        code = "".join(random.choice(ROOM_CHARS) for _ in range(4))
        if code not in ROOMS and code != "GLOB":
            return code
    return "BRIS"


# =============================================================================
# RFC 6455 WebSocket Frame Helpers (Zero External Dependencies!)
# =============================================================================
def encode_ws_frame(text: str) -> bytes:
    payload = text.encode("utf-8")
    n = len(payload)
    header = bytearray([0x81])  # FIN + text opcode
    if n < 126:
        header.append(n)
    elif n < 65536:
        header.append(126)
        header.extend(struct.pack("!H", n))
    else:
        header.append(127)
        header.extend(struct.pack("!Q", n))
    return bytes(header) + payload


async def send_ws_json(client, obj):
    writer = client["writer"]
    if writer.is_closing():
        return
    try:
        writer.write(encode_ws_frame(json.dumps(obj, separators=(",", ":"))))
        await writer.drain()
    except Exception:
        pass


async def read_ws_frame(reader: asyncio.StreamReader):
    b = await reader.readexactly(2)
    b1, b2 = b[0], b[1]
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    length = b2 & 0x7F
    if length == 126:
        length = struct.unpack("!H", await reader.readexactly(2))[0]
    elif length == 127:
        length = struct.unpack("!Q", await reader.readexactly(8))[0]
    if length > 256_000:
        raise ValueError("Frame too large")
    mask = await reader.readexactly(4) if masked else b""
    payload = await reader.readexactly(length) if length else b""
    if masked and payload:
        payload = bytes(payload[i] ^ mask[i & 3] for i in range(length))
    return opcode, payload


def leave_current_room(client):
    code = client.get("room")
    if not code:
        return None
    room = ROOMS.get(code)
    if room:
        parts = room.get("participants")
        if isinstance(parts, dict) and client["id"] in parts:
            p = parts[client["id"]]
            p["meters"] = max(int(p.get("meters", 0) or 0), int(client.get("max_meters", 0) or 0), int(client["state"].get("maxMeters", 0) or 0))
            p["stars"] = max(int(p.get("stars", 0) or 0), int(client.get("stars", 0) or 0))
            if client.get("alive", True) and room.get("status") == "playing":
                room["elim_seq"] = int(room.get("elim_seq", 0) or 0) + 1
                p["alive"] = False
                p["elim_order"] = room["elim_seq"]
                p["time"] = get_room_match_elapsed(room)
        if room.get("last_survivor_id") == client["id"]:
            room["last_survivor_meters"] = max(
                int(room.get("last_survivor_meters", 0) or 0),
                int(client.get("max_meters", 0) or 0),
                int(client["state"].get("maxMeters", 0) or 0),
            )
            if client.get("survival_time") is not None:
                room["last_survivor_time"] = float(client["survival_time"])
            else:
                room["last_survivor_time"] = get_room_match_elapsed(room)
        room["clients"].pop(client["id"], None)
        if not room["clients"]:
            ROOMS.pop(code, None)
        elif room.get("host_id") == client["id"]:
            # Transferir liderazgo automáticamente al siguiente jugador en la sala!
            next_host = next(iter(room["clients"].keys()))
            room["host_id"] = next_host
            room["clients"][next_host]["ready"] = True
    client["room"] = None
    client["ready"] = False
    return code


def build_match_standings(room, winner_id, now=None):
    parts = room.get("participants")
    entries = []
    if isinstance(parts, dict) and parts:
        source = list(parts.values())
    else:
        source = [
            {
                "id": c["id"],
                "name": c["name"],
                "skin": c.get("skin", "classic"),
                "meters": max(int(c.get("max_meters", 0) or 0), int(c["state"].get("maxMeters", 0) or 0)),
                "time": c.get("survival_time") if c.get("survival_time") is not None else get_room_match_elapsed(room, now),
                "stars": int(c.get("stars", 0) or 0),
                "alive": bool(c.get("alive", True)),
                "elim_order": int(c.get("elim_order", 0) or 0),
            }
            for c in room.get("clients", {}).values()
        ]

    for item in source:
        cid = item["id"]
        live = room.get("clients", {}).get(cid)
        meters = int(item.get("meters", 0) or 0)
        stars = int(item.get("stars", 0) or 0)
        name = item.get("name", "Jugador")
        skin = item.get("skin", "classic")
        alive = bool(item.get("alive", False))
        elim_order = int(item.get("elim_order", 0) or 0)
        tval = item.get("time")
        if live:
            name = live.get("name", name)
            skin = live.get("skin", skin)
            meters = max(meters, int(live.get("max_meters", 0) or 0), int(live["state"].get("maxMeters", 0) or 0))
            stars = max(stars, int(live.get("stars", 0) or 0))
            if live.get("survival_time") is not None:
                tval = float(live["survival_time"])
            elif alive:
                tval = get_room_match_elapsed(room, now)
        if tval is None:
            tval = get_room_match_elapsed(room, now) if alive else 0.0
        entries.append({
            "id": cid,
            "name": name,
            "skin": skin,
            "meters": meters,
            "time": round(max(0.0, float(tval)), 1),
            "stars": stars,
            "alive": alive,
            "elim_order": elim_order,
            "isWinner": bool(winner_id and cid == winner_id),
        })

    entries.sort(
        key=lambda e: (
            1 if e["isWinner"] else 0,
            1 if e["alive"] else 0,
            e["elim_order"],
            e["time"],
            e["meters"],
        ),
        reverse=True,
    )
    standings = []
    for idx, e in enumerate(entries, start=1):
        standings.append({
            "rank": idx,
            "id": e["id"],
            "name": e["name"],
            "skin": e["skin"],
            "meters": e["meters"],
            "time": e["time"],
            "stars": e["stars"],
            "isWinner": e["isWinner"],
        })
    return standings


def get_room_match_elapsed(room, now=None):
    go_at = room.get("go_at")
    if not go_at:
        return 0.0
    now = time.time() if now is None else now
    paused_extra = max(0.0, now - room["paused_at"]) if room.get("paused") and room.get("paused_at") else 0.0
    elapsed = now - float(go_at) - float(room.get("pause_accum", 0.0)) - paused_extra
    return round(max(0.0, elapsed), 2)


async def _safe_drain(writer):
    try:
        if not writer.is_closing():
            await asyncio.wait_for(writer.drain(), timeout=1.5)
    except Exception:
        pass


async def broadcast_room(code, obj, exclude_id=None, flush=False):
    room = ROOMS.get(code)
    if not room:
        return
    targets = [c for cid, c in list(room["clients"].items()) if cid != exclude_id]
    if not targets:
        return
    frame = encode_ws_frame(json.dumps(obj, separators=(",", ":")))
    writers = []
    for c in targets:
        w = c["writer"]
        if not w.is_closing():
            try:
                w.write(frame)
                if flush:
                    writers.append(w)
            except Exception:
                pass
    if flush and writers:
        await asyncio.gather(*(_safe_drain(w) for w in writers), return_exceptions=True)


def build_room_roster(code):
    room = ROOMS.get(code)
    if not room:
        return []
    host_id = room.get("host_id")
    roster = []
    for c in room["clients"].values():
        is_host = (c["id"] == host_id)
        roster.append({
            "id": c["id"],
            "name": c["name"],
            "skin": c["skin"],
            "trail": c["trail"],
            "hat": c.get("hat", "none"),
            "shirt": c.get("shirt", "none"),
            "backpack": c.get("backpack", "none"),
            "boots": c.get("boots", "classic"),
            "icon": c.get("icon", "compass"),
            "isHost": is_host,
            "ready": True if is_host else bool(c.get("ready", False)),
            "alive": bool(c.get("alive", True)),
            "meters": c["state"].get("meters", 0),
            "maxMeters": c["state"].get("maxMeters", 0),
            "state": c["state"],
        })
    return roster


def build_room_snapshot(code):
    room = ROOMS.get(code)
    if not room:
        return None
    alive_ids = [cid for cid, c in room["clients"].items() if c.get("alive", True)]
    return {
        "code": code,
        "hostId": room.get("host_id"),
        "mode": room.get("mode", "free"),
        "contact": bool(room.get("contact", False)),
        "status": room.get("status", "lobby"),
        "paused": bool(room.get("paused", False)),
        "pausedBy": room.get("paused_by", ""),
        "goAt": room.get("go_at"),
        "pauseAccum": round(float(room.get("pause_accum", 0.0)), 3),
        "serverNow": time.time(),
        "aliveIds": alive_ids,
        "maxPlayers": MAX_PLAYERS_PER_ROOM,
        "players": build_room_roster(code),
    }


async def evaluate_room_match_end(code):
    room = ROOMS.get(code)
    if not room or room.get("status") != "playing":
        return
    mode = room.get("mode", "free")
    if mode not in ("lava", "water", "boss", "storm", "elimination"):
        return

    clients = list(room["clients"].values())
    if not clients:
        return
    alive = [c for c in clients if c.get("alive", True)]
    had_multi = room.get("started_players", 1) >= 2

    if mode in ("lava", "water", "boss", "storm"):
        # En modos Battle Royale ascendentes (Lava, Agua, Jefe del Abismo, Tormenta): observan hasta el ÚLTIMO sobreviviente!
        if len(alive) == 1 and had_multi and not room.get("last_survivor_announced"):
            room["last_survivor_announced"] = True
            room["last_survivor_id"] = alive[0]["id"]
            room["last_survivor_name"] = alive[0]["name"]
            room["last_survivor_meters"] = max(
                int(alive[0].get("max_meters", 0) or 0),
                int(alive[0]["state"].get("maxMeters", 0) or 0),
            )
            await broadcast_room(code, {
                "type": "last_survivor",
                "id": alive[0]["id"],
                "name": alive[0]["name"],
                "serverNow": time.time(),
            }, flush=True)
        elif len(alive) == 0:
            now = time.time()
            winner_id = room.get("last_survivor_id")
            winner_name = room.get("last_survivor_name")
            winner_client = room["clients"].get(winner_id) if winner_id else None
            if not winner_name:
                # Si todos murieron al mismo instante o en 1 jugador, gana quien llegó más alto
                best = max(clients, key=lambda c: max(int(c.get("max_meters", 0) or 0), int(c["state"].get("maxMeters", 0) or 0)))
                winner_id = best["id"]
                winner_name = best["name"]
                winner_client = best
            if winner_client:
                winner_meters = max(
                    int(winner_client.get("max_meters", 0) or 0),
                    int(winner_client["state"].get("maxMeters", 0) or 0),
                )
                winner_time = winner_client.get("survival_time")
                if winner_time is None:
                    winner_time = get_room_match_elapsed(room, now)
            else:
                winner_meters = int(room.get("last_survivor_meters", 0) or 0)
                winner_time = room.get("last_survivor_time")
                if winner_time is None:
                    winner_time = get_room_match_elapsed(room, now)
            standings = build_match_standings(room, winner_id if had_multi else None, now) if had_multi else []
            w_part = room.get("participants", {}).get(winner_id, {}) if winner_id else {}
            w_live = room["clients"].get(winner_id) if winner_id else None
            w_skin = (w_live.get("skin") if w_live else None) or w_part.get("skin") or "classic"
            w_hat = (w_live.get("hat") if w_live else None) or w_part.get("hat") or "none"
            w_shirt = (w_live.get("shirt") if w_live else None) or w_part.get("shirt") or "none"
            w_backpack = (w_live.get("backpack") if w_live else None) or w_part.get("backpack") or "none"
            w_boots = (w_live.get("boots") if w_live else None) or w_part.get("boots") or "classic"
            w_trail = (w_live.get("trail") if w_live else None) or w_part.get("trail") or "classic"
            w_victory = (w_live.get("victory") if w_live else None) or w_part.get("victory") or "classic"
            room["status"] = "ended"
            win_reasons = {
                "lava": f"🌋 ¡ÚLTIMO SOBREVIVIENTE: {winner_name}!",
                "water": f"🌊 ¡SOBREVIVIENTE DE LA INUNDACIÓN: {winner_name}!",
                "boss": f"🐉 ¡ESCAPÓ DEL LEVIATÁN: {winner_name}!",
                "storm": f"🌪️ ¡DOMINÓ LA TORMENTA: {winner_name}!",
            }
            solo_reasons = {
                "lava": "🌋 ¡TE CONSUMIÓ LA LAVA!",
                "water": "🌊 ¡TE QUEDASTE SIN OXÍGENO!",
                "boss": "🐉 ¡DEVORADO POR EL ABISMO!",
                "storm": "🌪️ ¡CONSUMIDO POR LA TORMENTA!",
            }
            await broadcast_room(code, {
                "type": "match_over",
                "mode": mode,
                "winnerId": winner_id if had_multi else None,
                "winnerName": winner_name if had_multi else None,
                "winnerMeters": int(winner_meters) if had_multi else None,
                "winnerTime": round(float(winner_time), 1) if had_multi else None,
                "winnerSkin": w_skin if had_multi else None,
                "winnerHat": w_hat if had_multi else None,
                "winnerShirt": w_shirt if had_multi else None,
                "winnerBackpack": w_backpack if had_multi else None,
                "winnerBoots": w_boots if had_multi else None,
                "winnerTrail": w_trail if had_multi else None,
                "winnerVictory": w_victory if had_multi else None,
                "standings": standings,
                "reason": win_reasons.get(mode, win_reasons["lava"]) if had_multi else solo_reasons.get(mode, solo_reasons["lava"]),
                "serverNow": now,
            }, flush=True)
    elif mode == "elimination":
        if had_multi and len(alive) <= 1:
            now = time.time()
            winner_client = alive[0] if alive else None
            winner_id = winner_client["id"] if winner_client else None
            winner_name = winner_client["name"] if winner_client else None
            winner_meters = None
            winner_time = None
            if winner_client:
                winner_meters = max(
                    int(winner_client.get("max_meters", 0) or 0),
                    int(winner_client["state"].get("maxMeters", 0) or 0),
                )
                winner_time = get_room_match_elapsed(room, now)
            standings = build_match_standings(room, winner_id, now)
            w_part = room.get("participants", {}).get(winner_id, {}) if winner_id else {}
            w_skin = (winner_client.get("skin") if winner_client else None) or w_part.get("skin") or "classic"
            w_hat = (winner_client.get("hat") if winner_client else None) or w_part.get("hat") or "none"
            w_shirt = (winner_client.get("shirt") if winner_client else None) or w_part.get("shirt") or "none"
            w_backpack = (winner_client.get("backpack") if winner_client else None) or w_part.get("backpack") or "none"
            w_boots = (winner_client.get("boots") if winner_client else None) or w_part.get("boots") or "classic"
            w_trail = (winner_client.get("trail") if winner_client else None) or w_part.get("trail") or "classic"
            w_victory = (winner_client.get("victory") if winner_client else None) or w_part.get("victory") or "classic"
            room["status"] = "ended"
            await broadcast_room(code, {
                "type": "match_over",
                "mode": mode,
                "winnerId": winner_id,
                "winnerName": winner_name,
                "winnerMeters": int(winner_meters) if winner_meters is not None else None,
                "winnerTime": round(float(winner_time), 1) if winner_time is not None else None,
                "winnerSkin": w_skin if winner_id else None,
                "winnerHat": w_hat if winner_id else None,
                "winnerShirt": w_shirt if winner_id else None,
                "winnerBackpack": w_backpack if winner_id else None,
                "winnerBoots": w_boots if winner_id else None,
                "winnerTrail": w_trail if winner_id else None,
                "winnerVictory": w_victory if winner_id else None,
                "standings": standings,
                "reason": f"⏳ ¡CAMPEÓN DE ELIMINACIÓN: {winner_name}!" if winner_name else "⏳ ¡TODOS ELIMINADOS!",
                "serverNow": now,
            }, flush=True)
        elif not had_multi and len(alive) == 0:
            room["status"] = "ended"
            await broadcast_room(code, {
                "type": "match_over",
                "mode": mode,
                "winnerId": None,
                "winnerName": None,
                "reason": "⏳ ¡ELIMINADO!",
                "serverNow": time.time(),
            }, flush=True)


async def handle_ws_client(reader, writer, headers):
    global NEXT_CLIENT_ID
    ws_key = headers.get("sec-websocket-key", "").strip()
    accept = base64.b64encode(hashlib.sha1((ws_key + WS_GUID).encode("ascii")).digest()).decode("ascii")
    resp = (
        "HTTP/1.1 101 Switching Protocols\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {accept}\r\n"
        "\r\n"
    )
    writer.write(resp.encode("ascii"))
    await writer.drain()

    cid = f"p{NEXT_CLIENT_ID}"
    NEXT_CLIENT_ID += 1
    client = {
        "id": cid,
        "writer": writer,
        "room": None,
        "ready": False,
        "alive": True,
        "max_meters": 0,
        "stars": 0,
        "survival_time": None,
        "elim_order": 0,
        "name": f"Jugador {NEXT_CLIENT_ID - 1}",
        "skin": "classic",
        "trail": "classic",
        "hat": "none",
        "shirt": "none",
        "backpack": "none",
        "boots": "classic",
        "icon": "compass",
        "victory": "classic",
        "state": {"x": 255, "y": -44, "meters": 0, "maxMeters": 0, "alive": True, "hp": 100},
    }
    CLIENTS[cid] = client

    await send_ws_json(client, {
        "type": "welcome",
        "id": cid,
        "serverNow": time.time(),
        "leaderboard": ONLINE_LEADERBOARD[:20],
        "onlineCount": len(CLIENTS),
    })

    try:
        while True:
            opcode, payload = await read_ws_frame(reader)
            if opcode == 0x8:  # Close
                break
            elif opcode == 0x9:  # Ping -> Pong
                writer.write(bytes([0x8A, len(payload)]) + payload)
                await writer.drain()
                continue
            elif opcode != 0x1:
                continue

            try:
                msg = json.loads(payload.decode("utf-8"))
            except Exception:
                continue

            mtype = msg.get("type")

            if mtype in ("create_room", "join_room"):
                req_mode = str(msg.get("mode", "free")).lower()
                if req_mode not in VALID_MODES:
                    req_mode = "free"

                if mtype == "create_room":
                    code = gen_room_code()
                else:
                    raw = "".join(ch for ch in str(msg.get("code", "GLOBAL")).upper() if ch.isalnum())[:6]
                    code = raw or "GLOBAL"

                # Verificar límite máximo de 8 jugadores por sala ANTES de sacar de la sala anterior
                existing_room = ROOMS.get(code)
                if existing_room and cid not in existing_room["clients"] and len(existing_room["clients"]) >= MAX_PLAYERS_PER_ROOM:
                    await send_ws_json(client, {
                        "type": "room_error",
                        "error": f"La sala {code} está llena (máximo {MAX_PLAYERS_PER_ROOM} jugadores).",
                    })
                    continue

                old_room = leave_current_room(client)
                if old_room:
                    await broadcast_room(old_room, {"type": "player_left", "id": cid})
                    old_snap = build_room_snapshot(old_room)
                    if old_snap:
                        await broadcast_room(old_room, {"type": "room_update", **old_snap})

                client["name"] = str(msg.get("name", client["name"])).strip()[:14] or client["name"]
                client["skin"] = str(msg.get("skin", "classic"))[:20]
                client["trail"] = str(msg.get("trail", "classic"))[:20]

                is_new_room = code not in ROOMS
                if is_new_room:
                    ROOMS[code] = {
                        "clients": {},
                        "created": time.time(),
                        "mode": req_mode,
                        "contact": req_mode in ("lava", "elimination"),
                        "host_id": cid,
                        "status": "lobby",
                        "paused": False,
                        "paused_by": "",
                        "paused_at": None,
                        "pause_accum": 0.0,
                        "go_at": None,
                        "started_players": 0,
                        "last_survivor_announced": False,
                        "last_survivor_id": None,
                        "last_survivor_name": None,
                    }

                room = ROOMS[code]
                is_host = (room.get("host_id") == cid)
                client["ready"] = True if is_host else False
                # Si la sala ya está en partida de Lava o Eliminación, el que llega tarde entra como espectador hasta la siguiente ronda
                late_spectator = (room.get("status") == "playing" and room.get("mode") in ("lava", "elimination"))
                client["alive"] = not late_spectator
                client["state"] = {
                    "x": 255,
                    "y": -44,
                    "meters": 0,
                    "maxMeters": 0,
                    "alive": not late_spectator,
                    "hp": 0 if late_spectator else 100,
                }
                room["clients"][cid] = client
                client["room"] = code

                snap = build_room_snapshot(code)
                await send_ws_json(client, {
                    "type": "room_joined",
                    **snap,
                    "leaderboard": ONLINE_LEADERBOARD[:20],
                })
                await broadcast_room(code, {
                    "type": "player_joined",
                    "player": {
                        "id": cid,
                        "name": client["name"],
                        "skin": client["skin"],
                        "trail": client["trail"],
                        "isHost": is_host,
                        "ready": client["ready"],
                        "alive": client["alive"],
                        "meters": 0,
                        "maxMeters": 0,
                        "state": client["state"],
                    },
                    "hostId": room.get("host_id"),
                    "mode": room.get("mode"),
                    "status": room.get("status"),
                }, exclude_id=cid, flush=True)

            elif mtype == "set_ready":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room:
                    continue
                is_host = (room.get("host_id") == cid)
                client["ready"] = True if is_host else bool(msg.get("ready", False))
                snap = build_room_snapshot(code)
                if snap:
                    await broadcast_room(code, {"type": "room_update", **snap}, flush=True)

            elif mtype == "set_room_contact":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("host_id") != cid:
                    continue
                room["contact"] = bool(msg.get("contact", False))
                snap = build_room_snapshot(code)
                if snap:
                    await broadcast_room(code, {"type": "room_update", **snap}, flush=True)

            elif mtype == "player_bump":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("status") != "playing" or not room.get("contact"):
                    continue
                target_id = str(msg.get("targetId", ""))
                target = room["clients"].get(target_id)
                if target and target.get("alive", True) and target_id != cid:
                    await send_ws_json(target, {
                        "type": "player_bumped",
                        "fromId": cid,
                        "fromName": client["name"],
                        "kind": "stomp" if msg.get("kind") == "stomp" else "side",
                        "dir": 1 if float(msg.get("dir", 1)) >= 0 else -1,
                    })

            elif mtype == "set_room_mode":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("host_id") != cid:
                    continue
                new_mode = str(msg.get("mode", "free")).lower()
                if new_mode in VALID_MODES:
                    was_playing = (room.get("status") in ("playing", "ended")) or bool(msg.get("resetLobby", False))
                    room["mode"] = new_mode
                    # Al cambiar el modo, TODOS los invitados deben confirmar ✅ LISTO de nuevo!
                    for c in room["clients"].values():
                        c["ready"] = (c["id"] == room.get("host_id"))
                        c["alive"] = True
                        if was_playing:
                            c["state"] = {"x": 255, "y": -44, "meters": 0, "maxMeters": 0, "alive": True, "hp": 100}
                    if was_playing:
                        room["status"] = "lobby"
                        room["paused"] = False
                        room["paused_by"] = ""
                        room["paused_at"] = None
                        room["pause_accum"] = 0.0
                        room["go_at"] = None
                    snap = build_room_snapshot(code)
                    if snap:
                        evt_type = "return_lobby" if was_playing else "room_update"
                        await broadcast_room(code, {"type": evt_type, "reason": "mode_changed", **snap}, flush=True)

            elif mtype == "start_match":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room:
                    continue
                if room.get("host_id") != cid:
                    await send_ws_json(client, {
                        "type": "room_error",
                        "error": "Solo el líder de la sala puede iniciar la partida.",
                    })
                    continue

                # Verificar que todos los miembros estén LISTOS antes de arrancar!
                members = list(room["clients"].values())
                not_ready = [c["name"] for c in members if c["id"] != cid and not c.get("ready", False)]
                if not_ready:
                    ready_count = len(members) - len(not_ready)
                    await send_ws_json(client, {
                        "type": "room_error",
                        "error": f"Esperando a que todos pulsen LISTO ({ready_count}/{len(members)}). Falta: {', '.join(not_ready[:3])}.",
                    })
                    continue

                now = time.time()
                room["status"] = "playing"
                room["paused"] = False
                room["paused_by"] = ""
                room["paused_at"] = None
                room["pause_accum"] = 0.0
                room["go_at"] = now + 3.2
                room["started_players"] = len(members)
                room["last_survivor_announced"] = False
                room["last_survivor_id"] = None
                room["last_survivor_name"] = None
                room["last_survivor_meters"] = 0
                room["last_survivor_time"] = None
                room["elim_seq"] = 0
                room["participants"] = {}
                for c in members:
                    c["alive"] = True
                    c["max_meters"] = 0
                    c["stars"] = 0
                    c["survival_time"] = None
                    c["elim_order"] = 0
                    c["state"] = {"x": 255, "y": -44, "meters": 0, "maxMeters": 0, "alive": True, "hp": 100}
                    room["participants"][c["id"]] = {
                        "id": c["id"],
                        "name": c["name"],
                        "skin": c.get("skin", "classic"),
                        "hat": c.get("hat", "none"),
                        "shirt": c.get("shirt", "none"),
                        "backpack": c.get("backpack", "none"),
                        "boots": c.get("boots", "classic"),
                        "trail": c.get("trail", "classic"),
                        "victory": c.get("victory", "classic"),
                        "meters": 0,
                        "time": 0.0,
                        "stars": 0,
                        "alive": True,
                        "elim_order": 0,
                    }

                snap = build_room_snapshot(code)
                await broadcast_room(code, {
                    "type": "match_start",
                    "countdown": 3.2,
                    **(snap or {}),
                }, flush=True)

            elif mtype == "return_to_lobby":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("host_id") != cid:
                    continue
                room["status"] = "lobby"
                room["paused"] = False
                room["paused_by"] = ""
                room["paused_at"] = None
                room["pause_accum"] = 0.0
                room["go_at"] = None
                for c in room["clients"].values():
                    c["ready"] = (c["id"] == room.get("host_id"))
                    c["alive"] = True
                    c["max_meters"] = 0
                    c["survival_time"] = None
                    c["state"] = {"x": 255, "y": -44, "meters": 0, "maxMeters": 0, "alive": True, "hp": 100}
                snap = build_room_snapshot(code)
                if snap:
                    await broadcast_room(code, {"type": "return_lobby", **snap}, flush=True)

            elif mtype == "set_pause":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("status") != "playing":
                    continue
                paused = bool(msg.get("paused", False))
                now = time.time()
                if paused and not room.get("paused"):
                    room["paused"] = True
                    room["paused_by"] = client["name"]
                    room["paused_at"] = now
                elif not paused and room.get("paused"):
                    if room.get("paused_at"):
                        room["pause_accum"] = float(room.get("pause_accum", 0.0)) + max(0.0, now - room["paused_at"])
                    room["paused"] = False
                    room["paused_by"] = ""
                    room["paused_at"] = None
                await broadcast_room(code, {
                    "type": "room_pause",
                    "paused": bool(room.get("paused", False)),
                    "by": client["name"],
                    "pauseAccum": round(float(room.get("pause_accum", 0.0)), 3),
                    "serverNow": now,
                }, flush=True)

            elif mtype == "eliminate":
                code = client.get("room")
                room = ROOMS.get(code) if code else None
                if not room or room.get("status") != "playing":
                    continue
                if client.get("alive", True):
                    now = time.time()
                    client["alive"] = False
                    client["state"]["alive"] = False
                    client["state"]["hp"] = 0
                    if "meters" in msg:
                        mval = int(msg.get("meters", 0) or 0)
                        client["state"]["maxMeters"] = max(client["state"].get("maxMeters", 0), mval)
                    if "stars" in msg:
                        client["stars"] = max(int(client.get("stars", 0) or 0), int(msg.get("stars", 0) or 0))
                    client["max_meters"] = max(
                        int(client.get("max_meters", 0) or 0),
                        int(client["state"].get("maxMeters", 0) or 0),
                    )
                    if room.get("go_at"):
                        client["survival_time"] = get_room_match_elapsed(room, now)
                    else:
                        client["survival_time"] = round(max(0.0, float(msg.get("time", 0) or 0)), 2)
                    room["elim_seq"] = int(room.get("elim_seq", 0) or 0) + 1
                    client["elim_order"] = room["elim_seq"]
                    parts = room.get("participants")
                    if isinstance(parts, dict) and cid in parts:
                        parts[cid]["alive"] = False
                        parts[cid]["meters"] = client["max_meters"]
                        parts[cid]["stars"] = int(client.get("stars", 0) or 0)
                        parts[cid]["time"] = client["survival_time"]
                        parts[cid]["elim_order"] = client["elim_order"]
                    if room.get("last_survivor_id") == cid:
                        room["last_survivor_meters"] = client["max_meters"]
                        room["last_survivor_time"] = client["survival_time"]
                    alive_ids = [k for k, c in room["clients"].items() if c.get("alive", True)]
                    await broadcast_room(code, {
                        "type": "player_eliminated",
                        "id": cid,
                        "name": client["name"],
                        "reason": str(msg.get("reason", ""))[:80],
                        "aliveIds": alive_ids,
                        "serverNow": now,
                    }, flush=True)
                    await evaluate_room_match_end(code)

            elif mtype == "leave_room":
                old_room = leave_current_room(client)
                if old_room:
                    await broadcast_room(old_room, {"type": "player_left", "id": cid}, flush=True)
                    old_snap = build_room_snapshot(old_room)
                    if old_snap:
                        await broadcast_room(old_room, {"type": "room_update", **old_snap}, flush=True)
                    await evaluate_room_match_end(old_room)
                await send_ws_json(client, {"type": "room_left"})

            elif mtype == "state":
                code = client.get("room")
                if not code:
                    continue
                if "name" in msg:
                    client["name"] = str(msg["name"]).strip()[:14] or client["name"]
                if "skin" in msg:
                    client["skin"] = str(msg["skin"])[:24]
                if "trail" in msg:
                    client["trail"] = str(msg["trail"])[:24]
                if "hat" in msg:
                    client["hat"] = str(msg["hat"])[:24]
                if "shirt" in msg:
                    client["shirt"] = str(msg["shirt"])[:24]
                if "backpack" in msg:
                    client["backpack"] = str(msg["backpack"])[:24]
                if "boots" in msg:
                    client["boots"] = str(msg["boots"])[:24]
                if "icon" in msg:
                    client["icon"] = str(msg["icon"])[:24]
                if "victory" in msg:
                    client["victory"] = str(msg["victory"])[:24]

                # Nunca revivir por un paquete 'state' rezagado si el servidor ya marcó al cliente como eliminado!
                st_alive = bool(client.get("alive", True)) and bool(msg.get("alive", True))
                st = {
                    "x": round(float(msg.get("x", 255)), 1),
                    "y": round(float(msg.get("y", -44)), 1),
                    "vx": round(float(msg.get("vx", 0)), 1),
                    "vy": round(float(msg.get("vy", 0)), 1),
                    "facing": 1 if msg.get("facing", 1) >= 0 else -1,
                    "crouching": bool(msg.get("crouching", False)),
                    "crouchBlend": round(float(msg.get("crouchBlend", 0)), 2),
                    "grounded": bool(msg.get("grounded", False)),
                    "flyMode": bool(msg.get("flyMode", False)),
                    "freeze": bool(msg.get("freeze", False)),
                    "sticky": bool(msg.get("sticky", False)),
                    "bubble": bool(msg.get("bubble", False)),
                    "confuse": bool(msg.get("confuse", False)),
                    "meters": int(msg.get("meters", 0) or 0),
                    "maxMeters": int(msg.get("maxMeters", 0) or 0),
                    "alive": st_alive,
                    "hp": 0 if not st_alive else int(msg.get("hp", 100) or 0),
                }
                client["state"] = st
                client["max_meters"] = max(int(client.get("max_meters", 0) or 0), st["maxMeters"])
                if "stars" in msg:
                    client["stars"] = max(int(client.get("stars", 0) or 0), int(msg.get("stars", 0) or 0))
                room = ROOMS.get(code)
                if room and isinstance(room.get("participants"), dict) and cid in room["participants"]:
                    p = room["participants"][cid]
                    p["name"] = client["name"]
                    p["skin"] = client["skin"]
                    p["hat"] = client.get("hat", "none")
                    p["shirt"] = client.get("shirt", "none")
                    p["backpack"] = client.get("backpack", "none")
                    p["boots"] = client.get("boots", "classic")
                    p["trail"] = client.get("trail", "classic")
                    p["victory"] = client.get("victory", "classic")
                    p["meters"] = max(int(p.get("meters", 0) or 0), client["max_meters"])
                    p["stars"] = max(int(p.get("stars", 0) or 0), int(client.get("stars", 0) or 0))
                await broadcast_room(code, {
                    "type": "player_state",
                    "id": cid,
                    "name": client["name"],
                    "skin": client["skin"],
                    "trail": client["trail"],
                    "hat": client.get("hat", "none"),
                    "shirt": client.get("shirt", "none"),
                    "backpack": client.get("backpack", "none"),
                    "boots": client.get("boots", "classic"),
                    "icon": client.get("icon", "compass"),
                    "state": st,
                }, exclude_id=cid)

            elif mtype == "emote":
                code = client.get("room")
                emote = str(msg.get("emote", "👋"))[:4]
                if code:
                    await broadcast_room(code, {
                        "type": "player_emote",
                        "id": cid,
                        "emote": emote,
                    }, exclude_id=cid)

            elif mtype == "submit_score":
                if submit_online_score(msg):
                    # Notificar el ranking actualizado a todos los clientes conectados
                    frame = encode_ws_frame(json.dumps({
                        "type": "leaderboard",
                        "leaderboard": ONLINE_LEADERBOARD[:20],
                    }, separators=(",", ":")))
                    for c in list(CLIENTS.values()):
                        if not c["writer"].is_closing():
                            try:
                                c["writer"].write(frame)
                            except Exception:
                                pass

            elif mtype == "get_leaderboard":
                await send_ws_json(client, {
                    "type": "leaderboard",
                    "leaderboard": ONLINE_LEADERBOARD[:20],
                    "onlineCount": len(CLIENTS),
                })

            elif mtype == "identify":
                new_name = str(msg.get("name", "")).strip()[:14]
                if new_name:
                    client["name"] = new_name
                if "skin" in msg:
                    client["skin"] = str(msg["skin"])[:20]

            elif mtype == "check_friends":
                raw_names = msg.get("names", [])
                if isinstance(raw_names, list):
                    presence = {}
                    # Indexar clientes conectados por nombre en minúsculas
                    by_name = {}
                    for c in list(CLIENTS.values()):
                        if c["id"] == cid:
                            continue
                        nkey = str(c.get("name", "")).strip().lower()
                        if nkey:
                            by_name[nkey] = c
                    for n in raw_names[:40]:
                        nkey = str(n).strip().lower()
                        found = by_name.get(nkey)
                        if found:
                            presence[nkey] = {
                                "online": True,
                                "room": found.get("room"),
                                "skin": found.get("skin", "classic"),
                                "meters": found.get("state", {}).get("meters", 0),
                            }
                    await send_ws_json(client, {
                        "type": "friends_presence",
                        "presence": presence,
                        "onlineCount": len(CLIENTS),
                    })

    except (asyncio.IncompleteReadError, ConnectionError, OSError, ValueError):
        pass
    finally:
        old_room = leave_current_room(client)
        CLIENTS.pop(cid, None)
        if old_room:
            await broadcast_room(old_room, {"type": "player_left", "id": cid}, flush=True)
            old_snap = build_room_snapshot(old_room)
            if old_snap:
                await broadcast_room(old_room, {"type": "room_update", **old_snap}, flush=True)
            await evaluate_room_match_end(old_room)
        try:
            writer.close()
        except Exception:
            pass


# =============================================================================
# HTTP Static + API Handler (No-Cache + SPA/PWA Friendly)
# =============================================================================
def guess_mime(path: Path) -> str:
    ext = path.suffix.lower()
    if ext == ".js":
        return "application/javascript; charset=utf-8"
    if ext == ".css":
        return "text/css; charset=utf-8"
    if ext == ".html":
        return "text/html; charset=utf-8"
    if ext == ".json" or ext == ".webmanifest":
        return "application/manifest+json; charset=utf-8"
    if ext == ".svg":
        return "image/svg+xml"
    mime, _ = mimetypes.guess_type(str(path))
    return mime or "application/octet-stream"


async def send_http_response(writer, status_line, content_type, body: bytes):
    headers = (
        f"HTTP/1.1 {status_line}\r\n"
        f"Content-Type: {content_type}\r\n"
        f"Content-Length: {len(body)}\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Cache-Control: no-store, no-cache, must-revalidate, max-age=0\r\n"
        "Pragma: no-cache\r\n"
        "Expires: 0\r\n"
        "Connection: close\r\n"
        "\r\n"
    )
    writer.write(headers.encode("ascii") + body)
    await writer.drain()


async def handle_connection(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    try:
        request_line = await asyncio.wait_for(reader.readline(), timeout=10.0)
        if not request_line:
            writer.close()
            return
        parts = request_line.decode("latin-1", errors="ignore").strip().split(" ")
        if len(parts) < 2:
            writer.close()
            return
        method, raw_path = parts[0], parts[1]

        headers = {}
        while True:
            line = await reader.readline()
            if not line or line in (b"\r\n", b"\n"):
                break
            decoded = line.decode("latin-1", errors="ignore").strip()
            if ":" in decoded:
                k, v = decoded.split(":", 1)
                headers[k.strip().lower()] = v.strip()

        clean_path = raw_path.split("?", 1)[0]

        # Upgrade a WebSocket en /ws
        if clean_path == "/ws" and headers.get("upgrade", "").lower() == "websocket":
            await handle_ws_client(reader, writer, headers)
            return

        # Endpoint ligero de estado/salud para despliegues cloud (Render/Railway/Fly)
        if clean_path == "/api/health":
            body = json.dumps({
                "ok": True,
                "online": len(CLIENTS),
                "rooms": len(ROOMS),
            }).encode("utf-8")
            await send_http_response(writer, "200 OK", "application/json; charset=utf-8", body)
            writer.close()
            return

        if clean_path == "/":
            clean_path = "/index.html"

        rel = unquote(clean_path.lstrip("/"))
        target = (ROOT / rel).resolve()
        if not str(target).startswith(str(ROOT)) or not target.is_file():
            await send_http_response(writer, "404 Not Found", "text/plain; charset=utf-8", b"Not Found")
            writer.close()
            return

        body = target.read_bytes() if method != "HEAD" else b""
        await send_http_response(writer, "200 OK", guess_mime(target), body)
        writer.close()
    except Exception:
        try:
            writer.close()
        except Exception:
            pass


async def main():
    port = int(os.environ.get("PORT", "8090"))
    host = "0.0.0.0"
    server = await asyncio.start_server(handle_connection, host, port)
    print(f"BRISA ALTA Multiplayer HTTP+WS Server activo en http://localhost:{port} (WS: /ws)", flush=True)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    asyncio.run(main())
