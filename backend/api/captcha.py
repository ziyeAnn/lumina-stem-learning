"""Local, single-process CAPTCHA and request throttling. Not a distributed limiter."""
import base64
import hashlib
import hmac
import io
import secrets
import threading
import time
from collections import deque
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fastapi import HTTPException, Request

_lock = threading.Lock()
_challenges = {}
_limits = {}
_secret = secrets.token_bytes(32)
_TTL = 180
_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'


def _digest(challenge_id, answer):
    return hmac.new(_secret, (challenge_id + ':' + answer).encode(), hashlib.sha256).digest()


def client_ip(request):
    # Do not trust client-provided forwarding headers.
    return request.client.host if request.client else 'unknown'


def throttle(request, action, maximum, window):
    now = time.monotonic()
    key = (client_ip(request), action)
    with _lock:
        for k, (expiry, _) in list(_limits.items()):
            if expiry <= now:
                del _limits[k]
        if key not in _limits and len(_limits) >= 10000:
            raise HTTPException(429, 'Too many requests. Please try again later.')
        expiry, timestamps = _limits.setdefault(key, (now + window, deque()))
        while timestamps and timestamps[0] <= now - window:
            timestamps.popleft()
        if len(timestamps) >= maximum:
            raise HTTPException(429, 'Too many requests. Please try again later.')
        timestamps.append(now)
        _limits[key] = (now + window, timestamps)


def _image(answer):
    image = Image.new('RGB', (180, 58), '#edf0fa')
    draw = ImageDraw.Draw(image)
    for _ in range(7):
        draw.line([(secrets.randbelow(180), secrets.randbelow(58)), (secrets.randbelow(180), secrets.randbelow(58))], fill='#aab3d2', width=1)
    font = ImageFont.load_default()
    for i, letter in enumerate(answer):
        tile = Image.new('RGBA', (28, 35), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text((8, 9), letter, fill='#192e63', font=font)
        tile = tile.resize((56, 70), Image.Resampling.NEAREST).rotate(secrets.randbelow(31)-15, resample=Image.Resampling.BICUBIC)
        image.paste(tile, (i * 30 - 5, -7 + secrets.randbelow(9)), tile)
    for _ in range(100):
        draw.point((secrets.randbelow(180), secrets.randbelow(58)), fill='#aab3d2')
    out = io.BytesIO()
    image.save(out, format='PNG')
    return 'data:image/png;base64,' + base64.b64encode(out.getvalue()).decode('ascii')


def issue(request):
    throttle(request, 'captcha', 30, 60)
    now = time.monotonic()
    challenge_id = secrets.token_urlsafe(24)
    answer = ''.join(secrets.choice(_ALPHABET) for _ in range(5))
    image = _image(answer)
    with _lock:
        for k, (_, expiry, _) in list(_challenges.items()):
            if expiry <= now:
                del _challenges[k]
        if len(_challenges) >= 5000:
            raise HTTPException(429, 'Too many requests. Please try again later.')
        _challenges[challenge_id] = (_digest(challenge_id, answer), now + _TTL, client_ip(request))
    return {'challenge_id': challenge_id, 'image': image, 'expires_in': _TTL}


def verify(request, challenge_id, answer):
    throttle(request, 'auth', 12, 300)
    with _lock:
        entry = _challenges.pop(challenge_id, None)
    if not entry or entry[1] <= time.monotonic() or entry[2] != client_ip(request) or not hmac.compare_digest(entry[0], _digest(challenge_id, answer.strip().upper())):
        raise HTTPException(400, 'Invalid or expired verification code. Please try again.')
