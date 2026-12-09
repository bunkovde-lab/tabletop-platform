# Interface assets

Run `python art/ui/generate.py` from the checkout to reproduce SVG button, slot, node and thematic icon sources in dist/assets/ui.

Character equipment uses the existing transparent `dist/assets/equipment-atlas.png` and body atlases. `dist/visual-loadout.js` contains the catalog-to-silhouette mapping and `RIG_ART` lists source rectangles, origin/grip points, uniform target bounds and rotation corrections shared by the inventory Canvas and Phaser battle. Close helmet, different shield shapes and sword variants have separate entries. Defense slots with no item have no additional sprite; the base arms and leather footwear remain visible.

Body part source rectangles are in `dist/assets/*-frames.json`. No new texture is generated per animation frame.
