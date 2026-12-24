#!/usr/bin/env python3
"""Snapshot the public Cargo catalog into data/cargos.json.

The /cargo page renders from this file at build time, so the website lists
exactly the Cargos the Coordinator reports as enabled and approved. The Deploy
workflow runs it daily and commits the result when the catalog changed; run
it by hand with `mise run cargo:sync`.

Usage: sync-cargo-catalog.py [--base-url URL] [--check] [--allow-shrink]
  --check         exit 1 if data/cargos.json differs from production (no write)
  --allow-shrink  accept a live catalog under half the size of the saved one
"""

import argparse
import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_BASE_URL = "https://app.archipelag.io"
OUTPUT = Path(__file__).resolve().parent.parent / "data" / "cargos.json"

# The Cargo Registry's categories, as GET /api/v1/cargos?category= names them,
# with the registry's labels. A Cargo that is in none of them is "other".
CATEGORIES = {
    "generative": "Generative",
    "nlp": "NLP",
    "vision": "Vision",
    "audio": "Audio",
    "image-tools": "Image tools",
    "video": "Video",
    "document": "Documents",
    "developer": "Developer tools",
    "other": "Other",
}

# Coordinator runtime_type -> filter key, short icon label, sidebar label
FORMATS = {
    "llmcpp": ("gguf", "GGUF", "GGUF"),
    "container": ("containers", "OCI", "Containers"),
    "onnx": ("onnx", "ONNX", "ONNX"),
    "wasm": ("wasm", "WASM", "WASM"),
    "diffusers": ("diffusers", "DIFF", "Diffusers"),
    "coreml": ("coreml", "CML", "CoreML"),
    "webgpu": ("webgpu", "WGPU", "WebGPU (browser)"),
    "exo": ("exo", "EXO", "Exo (multi-Island)"),
}


def fetch(base_url, query=""):
    url = f"{base_url}/api/v1/cargos{query}"
    # The edge rejects urllib's default user agent with 403
    headers = {"Accept": "application/json", "User-Agent": "archipelag.io-website/cargo-sync"}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)["cargos"]


def price(value):
    """Credits per Job as a number (the API sends a decimal string)."""
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def with_added_dates(cargos, previous, today):
    """Keep each Cargo's first-seen date across syncs, so the page can mark new ones.

    Cargos already in the previous snapshot keep its date (None for those listed
    before dates were recorded); Cargos new to the catalog get today's date.
    """
    known = {c["slug"]: c.get("added") for c in previous}
    for cargo in cargos:
        cargo["added"] = known[cargo["slug"]] if cargo["slug"] in known else today
    return cargos


def size_label(mb):
    if not mb:
        return None
    return f"{mb / 1024:.0f} GB" if mb >= 1024 else f"{mb} MB"


def build(base_url):
    category_of = {}
    for category in CATEGORIES:
        if category == "other":
            continue
        for cargo in fetch(base_url, f"?category={category}"):
            category_of.setdefault(cargo["slug"], category)

    cargos = []
    for cargo in fetch(base_url):
        runtime = cargo["runtime_type"]
        fmt, icon, label = FORMATS.get(runtime, (runtime, runtime[:4].upper(), runtime))
        vram = size_label(cargo.get("required_vram_mb"))
        ram = size_label(cargo.get("required_ram_mb"))
        cargos.append({
            "slug": cargo["slug"],
            "name": cargo["name"],
            "description": cargo.get("description") or "",
            "runtime_type": runtime,
            "format": fmt,
            "format_icon": icon,
            "format_label": label,
            "category": category_of.get(cargo["slug"], "other"),
            "requirement": f"{vram} VRAM" if vram else (f"{ram} RAM" if ram else None),
            "gpu": bool(cargo.get("required_vram_mb")),
            # Memory the Island needs, in MB: VRAM for GPU Cargos, RAM otherwise.
            # The page's "Fits in" filter and size sort use it.
            "memory_mb": cargo.get("required_vram_mb") or cargo.get("required_ram_mb") or 0,
            "price": price(cargo.get("price_per_job")),
            # LLMs answer on the OpenAI-compatible chat endpoint; everything else is a Job
            "api": "chat" if runtime == "llmcpp" else "job",
            # False for models that no Island software can run yet
            "runnable": cargo.get("runnable", True),
        })

    order = list(CATEGORIES)
    # Language models first, they are what most visitors look for
    cargos.sort(key=lambda c: (order.index(c["category"]), c["api"] != "chat", c["name"].lower()))
    return cargos


def facets(cargos):
    """Sidebar filter options with counts, in display order."""
    def count(field, key):
        return sum(1 for c in cargos if c[field] == key)

    formats = [
        {"key": key, "label": label, "count": count("format", key)}
        for key, _icon, label in FORMATS.values()
    ]
    categories = [
        {"key": key, "label": label, "count": count("category", key)}
        for key, label in CATEGORIES.items()
    ]
    formats.sort(key=lambda f: -f["count"])
    return {
        "formats": [f for f in formats if f["count"]],
        "categories": [c for c in categories if c["count"]],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--allow-shrink", action="store_true")
    args = parser.parse_args()

    current = json.loads(OUTPUT.read_text())["cargos"] if OUTPUT.exists() else []
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    cargos = with_added_dates(build(args.base_url.rstrip("/")), current, today)

    if args.check:
        if current != cargos:
            print(f"data/cargos.json is stale: {len(current)} saved vs {len(cargos)} live")
            return 1
        print(f"data/cargos.json is current ({len(cargos)} Cargos)")
        return 0

    # An outage or a broken API response must not empty the public page
    if not cargos or (len(cargos) * 2 < len(current) and not args.allow_shrink):
        print(
            f"Refusing to replace {len(current)} saved Cargos with {len(cargos)} live ones; "
            "rerun with --allow-shrink if the catalog really shrank",
            file=sys.stderr,
        )
        return 2

    if current == cargos and OUTPUT.exists():
        print(f"data/cargos.json is current ({len(cargos)} Cargos); not rewritten")
        return 0

    snapshot = {
        "source": f"{args.base_url.rstrip('/')}/api/v1/cargos",
        "fetched_at": today,
        "count": len(cargos),
        **facets(cargos),
        "cargos": cargos,
    }
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(cargos)} Cargos to {OUTPUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
