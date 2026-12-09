"""Rebuild the designer handoff from tracked project files; no credentials or external inputs."""
from pathlib import Path
import zipfile
root=Path(__file__).resolve().parents[1]
with zipfile.ZipFile(root/'dist/folmer-design-kit.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in (root/'docs/folmer').glob('*.md'):z.write(p,'docs/'+p.name)
 for p in (root/'dist/assets/folmer').iterdir():
  if p.is_file():z.write(p,'assets/'+p.name)
 for n in ['asset-standard.js','folmer-rig.js','folmer-combat.js','visual-loadout.js']:z.write(root/'dist'/n,'runtime/'+n)
 for p in (root/'art/folmer/source').iterdir():z.write(p,'source/'+p.name)
print('dist/folmer-design-kit.zip')
