"""Build the ANIM-001.2 artist guide and a self-contained technical import example."""
from copy import deepcopy
from pathlib import Path
import json
import math
import shutil
import zipfile

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'dist/assets'
REFERENCE = ASSETS / 'packs/reference'
DOCS = ROOT / 'docs/anim-001'
CELL = 512
FAR_BONES = ('arm_r_upper', 'arm_r_lower', 'hand_r', 'leg_r_upper', 'leg_r_lower', 'foot_r')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def project_to_cell(image, source, target):
    """Match both joint positions and preserve the original canonical width."""
    zoom = target['scale'] / source['scale']
    old_x, old_y = source['pivot']
    new_x, new_y = target['pivot']
    return image.transform(
        (CELL, CELL), Image.Transform.AFFINE,
        (zoom, 0, old_x - zoom * new_x, 0, zoom, old_y - zoom * new_y),
        Image.Resampling.BICUBIC,
    )


def main():
    rig_path = ASSETS / 'rigs/humanoid_v1.json'
    rig = read_json(rig_path)
    bones = {bone['id']: bone for bone in rig['bones']}
    original = read_json(REFERENCE / 'manifest.json')
    near = {part['anatomy']: part for part in original['parts']}
    manifest = {
        'id': 'folmer-anatomy-v1-1-example',
        'version': 1,
        'standard': rig['id'],
        'anatomyLayout': 'split',
        'author': 'Folmer project / technical reference',
        'license': original['license'],
        'rig': '../dist/assets/rigs/humanoid_v1.json',
        'sheet': {'image': 'body.example.png', 'columns': 4, 'rows': 4},
        'parts': [],
    }
    sources = [(part, None) for part in near.values()]
    sources.extend((near[bones[bone]['anatomy']], bone) for bone in FAR_BONES)

    plain = Image.new('RGBA', (4 * CELL, 4 * CELL))
    guide = Image.new('RGBA', plain.size, '#1b2025')
    draw = ImageDraw.Draw(guide)
    title = ImageFont.truetype(FONT, 24)
    small = ImageFont.truetype(FONT, 19)
    for index, (source, bone_id) in enumerate(sources):
        part = {key: deepcopy(value) for key, value in source.items()
                if key not in ('image', 'pack', 'standard')}
        if bone_id:
            part['id'] += '_far'
            part['bone'] = bone_id
            if part['anatomy'] in {'thigh', 'shin'}:
                part['pivot'] = part['proximal'] = [256, 76]
                part['distal'] = [256, 434]
            length = bones[bone_id]['length']
            if length:
                part['scale'] = length / math.dist(part['proximal'], part['distal'])
            if bone_id == 'hand_r':
                grip = rig['sockets']['weapon_r']['position']
                part['sockets']['grip'] = [round(p + v / part['scale'], 8)
                                           for p, v in zip(part['pivot'], grip)]
            if bone_id == 'foot_r':
                part['sockets']['sole'] = [256, round(part['pivot'][1] - rig['ankleY'] / part['scale'], 8)]
        col, row = index % 4, index // 4
        part['cell'] = [col, row]
        manifest['parts'].append(part)
        x, y = col * CELL, row * CELL
        with Image.open(REFERENCE / source['image']) as image:
            sprite = project_to_cell(image, source, part) if bone_id else image.copy()
        plain.alpha_composite(sprite, (x, y))
        guide.alpha_composite(sprite, (x, y))
        draw.rectangle((x, y, x + CELL - 1, y + CELL - 1), outline='#6b7b88', width=2)
        points = [('P', part['pivot'], '#ff997c'), ('D', part['distal'], '#89d4ff')]
        points.extend((label, position, '#b8e889') for label, position in part['sockets'].items())
        for label, point, color in points:
            if point is None:
                continue
            px, py = x + point[0], y + point[1]
            draw.ellipse((px - 6, py - 6, px + 6, py + 6), outline=color, width=3)
            draw.text((px + 11, py - 12), f'{label} {point[0]:g},{point[1]:g}', fill=color, font=small)
        draw.rectangle((x + 2, y + 463, x + 509, y + 509), fill='#242b33')
        draw.text((x + 14, y + 473), f'{index + 1:02d}  {part["id"]}', fill='#f1ebe2', font=title)

    draw.rectangle((1536, 1536, 2047, 2047), outline='#6b7b88', width=2)
    draw.text((1560, 1570), '16  RESERVE', fill='#f1ebe2', font=title)
    draw.multiline_text(
        (1560, 1630),
        'ANIM-001.2  /  FOLMER_HUMANOID_V1\n'
        '4 × 4 cells  /  512 × 512 px\n'
        'P  pivot / proximal   D  distal\n'
        'Facing right. Coordinates local to cell.\n'
        'Far silhouettes are placement guides.\n'
        'Draw the inner surfaces separately.',
        fill='#c2ccd4', font=small, spacing=12,
    )

    build = ROOT / 'build/anim-001-designer-kit-v1.1'
    example = build / 'example'
    example.mkdir(parents=True, exist_ok=True)
    (build / 'dist/assets/rigs').mkdir(parents=True, exist_ok=True)
    shutil.copyfile(rig_path, build / 'dist/assets/rigs/humanoid_v1.json')
    shutil.copyfile(DOCS / 'ANIM-001.2.md', build / 'README.md')
    guide.save(build / 'sprite-sheet-template-4x4.png', optimize=True)
    plain.save(example / 'body.example.png', optimize=True)
    Image.new('RGBA', plain.size).save(build / 'sprite-sheet-blank-4x4.png', optimize=True)
    for group, ids in [('equipment', {'sword', 'chest'}), ('mutationResources', {'claw_hand', 'chitin_forearm'})]:
        manifest[group] = []
        for source in original[group]:
            if source['id'] in ids:
                part = deepcopy(source)
                part['image'] = source['id'] + '.png'
                shutil.copyfile(REFERENCE / source['image'], example / part['image'])
                manifest[group].append(part)
    manifest['mutations'] = [m for m in original['mutations'] if m['id'] in {'hand', 'forearm'}]
    write_json(example / 'manifest.json', manifest)
    (build / 'tools/asset-pipeline').mkdir(parents=True, exist_ok=True)
    shutil.copyfile(Path(__file__).with_name('import-pack.py'), build / 'tools/asset-pipeline/import-pack.py')
    archive = ROOT / 'dist/anim-001-designer-kit-v1.1.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as out:
        for path in sorted(build.rglob('*')):
            if path.is_file():
                out.write(path, path.relative_to(build))
    print(archive)


if __name__ == '__main__':
    main()
