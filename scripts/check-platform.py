#!/usr/bin/env python3
"""Check from outside that the platform is up: the app's health and Islands' NATS endpoint.

The Coordinator emails admins about its own problems, but can't when it or its
server is down. Exits 1 when a check still fails after a few tries, so a
restart or a deploy doesn't count as an outage.
"""
import json
import socket
import sys
import time
import urllib.request

HEALTH_URL = "https://app.archipelag.io/api/v1/health"
NATS = ("sail.archipelag.io", 4222)
TRIES = 4
PAUSE_SECONDS = 20


def check_health():
    # The edge rejects urllib's default user agent with 403
    req = urllib.request.Request(HEALTH_URL, headers={"User-Agent": "archipelag.io-website/uptime"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        body = json.load(resp)
    if body.get("status") != "ok":
        raise RuntimeError(f"health says {body}")


def check_nats():
    """The server greets with an INFO line before it switches to TLS."""
    with socket.create_connection(NATS, timeout=15) as sock:
        greeting = sock.recv(5)
    if not greeting.startswith(b"INFO"):
        raise RuntimeError(f"unexpected greeting {greeting!r}")


def failure(check):
    for attempt in range(TRIES):
        if attempt:
            time.sleep(PAUSE_SECONDS)
        try:
            check()
            return None
        except Exception as error:  # any failure means "not reachable as expected"
            last = error
    return last


def main():
    failed = False
    for name, check in (("App and API", check_health), ("NATS for Islands", check_nats)):
        error = failure(check)
        print(f"{name}: {'ok' if error is None else f'DOWN ({error})'}", flush=True)
        failed = failed or error is not None
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
