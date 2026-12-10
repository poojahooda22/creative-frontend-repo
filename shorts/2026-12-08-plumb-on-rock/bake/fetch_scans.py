"""Downloads the two CC0 rock scans from Poly Haven (polyhaven.com) that bake/cliffs.py puts on the
walls, into scans/ beside this short. scans/ is ignored by git: the maps are large and are fetched,
not committed. Each file's size and MD5 are checked against Poly Haven's file list.

  python bake/fetch_scans.py

Plain Python 3, no packages. Run it once on any machine before rendering.
"""

import hashlib
import json
import urllib.request
from pathlib import Path

# Both by Amal Kumar, CC0. marble_cliff_03 is 5.7 m of cliff with blocky fractures and horizontal
# strata (the left wall); marble_cliff_01 is 4.3 m with tall vertical fractures (the right pillar).
SCANS = ("marble_cliff_03", "marble_cliff_01")
# Colour, roughness and AO as JPEG; normal and height as EXR, where 8-bit steps would show.
MAPS = {"Diffuse": "jpg", "nor_gl": "exr", "Rough": "jpg", "Displacement": "exr", "AO": "jpg"}
RESOLUTION = "4k"
HEADERS = {"User-Agent": "blender-bake-script/1.0"}
OUT = Path(__file__).resolve().parent.parent / "scans"


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def main() -> None:
    for asset in SCANS:
        listing = json.loads(fetch(f"https://api.polyhaven.com/files/{asset}"))
        folder = OUT / asset
        folder.mkdir(parents=True, exist_ok=True)
        for kind, fmt in MAPS.items():
            entry = listing[kind][RESOLUTION][fmt]
            target = folder / entry["url"].rsplit("/", 1)[1]
            if target.exists() and hashlib.md5(target.read_bytes()).hexdigest() == entry["md5"]:
                print(f"have  {target.name}")
                continue
            data = fetch(entry["url"])
            if len(data) != entry["size"] or hashlib.md5(data).hexdigest() != entry["md5"]:
                raise RuntimeError(f"{entry['url']}: size or MD5 does not match Poly Haven's list")
            target.write_bytes(data)
            print(f"wrote {target.name} ({len(data) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
