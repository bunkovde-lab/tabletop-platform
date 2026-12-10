"""Build socket-preserving variants and item icons from the approved Folmer art."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "dist/assets"
PACKS = ASSETS / "packs"
OUTPUT = PACKS / "classic-armory"
SOURCES = {}

for pack_name in ("classic-refit", "arena-wardrobe"):
    folder = PACKS / pack_name
    manifest = json.loads((folder / "manifest.runtime.json").read_text())
    atlas = Image.open(folder / manifest["atlas"]).convert("RGBA")
    for resource in manifest["equipment"]:
        x, y, width, height = manifest["frames"][resource["id"]]["rect"]
        resource = deepcopy(resource)
        trim = manifest["frames"][resource["id"]]["trim"]
        resource["pivot"] = [value - offset for value, offset in zip(resource["pivot"], trim)]
        SOURCES[resource["id"]] = (resource, atlas.crop((x, y, x + width, y + height)))

VARIANTS = [
    ("armory-sica", "sword", "curved"),
    ("armory-falx", "sword", "heavy"),
    ("armory-pike", "spear", "long"),
    ("armory-fork", "spear", "fork"),
    ("armory-tower", "shield", "tower"),
    ("armory-hook", "buckler", "hook"),
    ("armory-open", "helmet", "open"),
    ("armory-mace", "sword", "mace"),
]


def reshape(resource, source, transform):
    width, height = source.size
    px, py = resource["pivot"]
    if transform == "mace":
        image = Image.new("RGBA", source.size)
        draw = ImageDraw.Draw(image)
        top, neck = round(py * .19), round(py * .43)
        half = round(width * .28)
        draw.rounded_rectangle((px - half * .25, neck, px + half * .25, py), radius=3,
                               fill="#66523f", outline="#2b2723", width=2)
        draw.polygon([(px-half,top+9),(px-half*.54,top),(px+half*.54,top),
                      (px+half,top+9),(px+half*.86,neck),(px-half*.86,neck)],
                     fill="#575953", outline="#272823", width=2)
        draw.polygon([(px-half*.42,top+3),(px+half*.1,top+3),(px+half*.08,neck-3),
                      (px-half*.5,neck-3)], fill="#a3a399")
        draw.line((px+half*.5,top+7,px+half*.43,neck-3),fill="#323830",width=3)
        grip_start = round(py * .84)
        image.alpha_composite(source.crop((0, grip_start, width, height)), (0, grip_start))
        return image
    if transform in ("curved", "heavy"):
        pad = width // 2
        image = Image.new("RGBA", (width + 2 * pad, height))
        for y in range(height):
            bend = max(0, (py - y) / py)
            row = source.crop((0, y, width, y + 1))
            if transform == "heavy":
                row = row.resize((round(width * (1 + .8 * bend)), 1), Image.Resampling.BICUBIC)
            shift = round(pad + bend ** 2 * pad * .8 - (row.width - width) * px / width)
            image.paste(row, (shift, y))
        resource["pivot"][0] += pad
        resource["scale"] *= .9 if transform == "curved" else 1.07
        return image
    if transform in ("long", "tower"):
        fx, fy = (.88, 1.07) if transform == "long" else (1.03, 1.19)
        resource["pivot"] = [round(px * fx), round(py * fy)]
        return source.resize((round(width * fx), round(height * fy)), Image.Resampling.LANCZOS)
    if transform == "fork":
        pad = width // 3
        image = Image.new("RGBA", (width + 2 * pad, height))
        image.alpha_composite(source, (pad, 0))
        head_height = round(height * .16)
        prong = source.crop((0, 0, width, head_height)).resize((round(width * .54), head_height))
        for direction in (-1, 1):
            x = round(pad + px * .46 + direction * pad * .72)
            image.alpha_composite(prong, (max(0, x), round(height * .035)))
        resource["pivot"][0] += pad
        resource["scale"] *= .92
        return image
    if transform == "hook":
        pad = width // 8
        image = Image.new("RGBA", (width + pad, height))
        draw = ImageDraw.Draw(image)
        draw.arc((width * .67, height * .17, width + pad - 2, height * .66), -124, 121, "#3b3530", pad)
        draw.arc((width * .67, height * .17, width + pad - 3, height * .66), -124, 121, "#a19b8d", max(1, pad // 3))
        image.alpha_composite(source)
        resource["scale"] *= .78
        return image
    # Keep the crown and the back of the helmet. Cut above the eye line,
    # behind the jaw, and trim the closed helmet's long neck plates.
    image = source.copy()
    mask = Image.new("L", (width * 4, height * 4))
    outline = [(0, 0), (1, 0), (1, .33), (.78, .33), (.60, .36),
               (.52, .41), (.46, .47), (.44, .55), (.44, .64),
               (.47, .72), (.52, .78), (.49, .82), (0, .78)]
    ImageDraw.Draw(mask).polygon([(round(x * mask.width), round(y * mask.height))
                                  for x, y in outline], fill=255)
    image.putalpha(ImageChops.multiply(image.getchannel("A"),
                                      mask.resize(image.size, Image.Resampling.LANCZOS)))
    resource["offset"] = [-8, -6]
    resource["coversAnatomy"] = False
    return image



def build_pack():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    resources = []
    frames = {}
    atlas = Image.new("RGBA", (768, 1024))
    left, top, shelf = 2, 2, 0
    for name, source, transform in VARIANTS:
        resource, original = SOURCES[source]
        resource = deepcopy(resource)
        resource["id"] = name
        image = reshape(resource, original, transform)
        factor = min(1, 390 / max(image.size))
        if factor < 1:
            image = image.resize(tuple(round(dimension * factor) for dimension in image.size), Image.Resampling.LANCZOS)
            resource["pivot"] = [position * factor for position in resource["pivot"]]
            resource["scale"] /= factor
        if left + image.width + 2 > atlas.width:
            left, top, shelf = 2, top + shelf + 2, 0
        if top + image.height + 2 > atlas.height:
            raise ValueError("Classic armory sprites exceed atlas")
        atlas.alpha_composite(image, (left, top))
        frames[name] = {"rect": [left, top, image.width, image.height], "trim": [0, 0], "sourceSize": list(image.size)}
        left += image.width + 2
        shelf = max(shelf, image.height)
        resources.append(resource)
        SOURCES[name] = resource, image
    atlas.crop((0, 0, atlas.width, top + shelf + 2)).save(OUTPUT / "atlas.webp", lossless=True, method=6)
    manifest = {"id": "folmer-classic-armory-v1", "standard": "FOLMER_HUMANOID_V1",
                "kind": "equipment", "version": 1, "revision": 3, "atlas": "atlas.webp",
                "displayName": "Оружейная классического бойца", "equipment": resources,
                "parts": [], "resourceCount": len(resources), "frames": frames}
    (OUTPUT / "manifest.runtime.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


def build_icons():
    code = """
import {CATALOG} from './dist/shop.js';
import {equipmentParts,equipmentTint} from './dist/classic-loadout.js';
const bases=[
 {id:'base-sword',slot:'weapon',role:'murmillo'},
 {id:'base-spear',slot:'weapon',role:'retiarius'},
 {id:'base-shield',slot:'offhand',role:'murmillo'},
];
console.log(JSON.stringify([...CATALOG,...bases].map(item=>({
 id:item.id, slot:item.slot, resource:equipmentParts(item.slot,item.role,item)[0][1], tint:equipmentTint(item)
}))));
"""
    icons = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=ROOT))
    cell, columns = 64, 8
    rows = (len(icons) + columns - 1) // columns
    atlas = Image.new("RGBA", (columns * cell, rows * cell))
    for index, icon in enumerate(icons):
        source = SOURCES[icon["resource"]][1].copy()
        if icon["slot"] == "weapon":
            source = source.rotate(-34, resample=Image.Resampling.BICUBIC, expand=True)
            source = source.crop(source.getbbox())
        source.thumbnail((54, 56), Image.Resampling.LANCZOS)
        tinted = ImageChops.multiply(source.convert("RGB"), Image.new("RGB", source.size, tuple(icon["tint"])))
        tinted.putalpha(source.getchannel("A"))
        left, top = index % columns * cell, index // columns * cell
        atlas.alpha_composite(tinted, (left + (cell - tinted.width) // 2, top + (cell - tinted.height) // 2))
    atlas.save(ASSETS / "armory-icons.webp", lossless=True, method=6)
    keys = json.dumps([icon["id"] for icon in icons], ensure_ascii=False)
    (ROOT / "dist/armory-icon-layout.js").write_text(
        f"// Built by tools/asset-pipeline/build-classic-armory.py.\nexport const ICON_ROWS={rows};\nexport const ICON_IDS={keys};\n"
    )


build_pack()
build_icons()
