import {library, validateManifest, registerPack, registerAnimationFrames} from './library.js?v=classic-armory';

function sliceRegion(resource, sheet, grid) {
 if (resource.cell) {
  const [col, row] = resource.cell;
  const {columns, rows} = grid;
  if (![col, row, columns, rows].every(Number.isInteger) || col < 0 || row < 0 || col >= columns || row >= rows) {
   throw Error('Неверная ячейка ' + resource.id);
  }
  const left = Math.round(col * sheet.width / columns), top = Math.round(row * sheet.height / rows);
  const right = Math.round((col + 1) * sheet.width / columns), bottom = Math.round((row + 1) * sheet.height / rows);
  return [left, top, right - left, bottom - top];
 }
 return resource.rect;
}

function sourceBounds(ctx, width, height, resource) {
 const data = ctx.getImageData(0, 0, width, height).data;
 let left = width, top = height, right = -1, bottom = -1, transparent = false;
 for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
   const alpha = data[(y * width + x) * 4 + 3];
   if (alpha < 255) transparent = true;
   if (!alpha) continue;
   left = Math.min(left, x); top = Math.min(top, y);
   right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
 }
 if (right < 0) throw Error('Пустой спрайт ' + resource.id);
 if (!transparent && !resource.allowOpaque) throw Error('Нет прозрачности ' + resource.id);
 return [left, top, right - left + 1, bottom - top + 1];
}

// Browser companion to the CLI. Accepts the manifest and its PNGs; no server or external service.
export async function importFiles(scene, files) {
 const list = Array.from(files);
 const manifests = list.filter(file => /manifest(?:\.runtime)?\.json$/.test(file.name));
 if (manifests.length !== 1) throw Error('Выбери один manifest.json или manifest.runtime.json и PNG пакета');
 const manifest = JSON.parse(await manifests[0].text());
 validateManifest(manifest);
 const key = 'anim-pack:' + manifest.id;
 if (library.packs.has(manifest.id) || scene.textures.exists(key)) throw Error('Пакет с таким ID уже загружен');
 const entries = [...(manifest.parts || []), ...(manifest.equipment || []), ...(manifest.mutationResources || []), ...(manifest.effects || [])];

 async function loadImage(name) {
  const basename = name.replaceAll('\\', '/').split('/').pop();
  const candidates = list.filter(file => file.name === basename);
  if (candidates.length !== 1) throw Error('Отсутствует или неоднозначен файл ' + name);
  const url = URL.createObjectURL(candidates[0]), image = new Image();
  try {
   image.src = url;
   await image.decode();
   return image;
  } finally { URL.revokeObjectURL(url); }
 }

 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 2048;
 const ctx = canvas.getContext('2d');
 if (manifest.atlas && manifest.frames) {
  const image = await loadImage(manifest.atlas);
  if (image.width > 2048 || image.height > 2048 ||
      Object.values(manifest.frames).some(({rect: [x, y, w, h]}) => x < 0 || y < 0 || x + w > image.width || y + h > image.height)) {
   throw Error('Кадры выходят за пределы атласа');
  }
  canvas.width = image.width;
  canvas.height = image.height;
  ctx.drawImage(image, 0, 0);
 } else {
  const grid = manifest.sheet;
  const sheet = grid ? await loadImage(grid.image) : null;
  if (sheet && manifest.anatomyLayout === 'split' &&
      (sheet.width !== 2048 || sheet.height !== 2048 || grid.columns !== 4 || grid.rows !== 4)) {
   throw Error('Лист раздельной анатомии должен иметь сетку 4×4 по 512 px');
  }
  const sprites = [];
  for (const resource of entries) {
   const image = resource.image ? await loadImage(resource.image) : sheet;
   if (!image) throw Error('Нет изображения ' + resource.id);
   const rect = resource.image ? [0, 0, image.width, image.height] : sliceRegion(resource, sheet, grid);
   const [x, y, w, h] = rect || [];
   if (![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || w <= 0 || h <= 0 ||
       x + w > image.width || y + h > image.height) {
    throw Error('Сегмент выходит за границы листа ' + resource.id);
   }
   if (resource.sourceSize && (resource.sourceSize[0] !== w || resource.sourceSize[1] !== h)) {
    throw Error('Размер изображения не совпадает с sourceSize ' + resource.id);
   }
   const source = document.createElement('canvas');
   source.width = w;
   source.height = h;
   const sourceCtx = source.getContext('2d', {willReadFrequently: true});
   sourceCtx.drawImage(image, ...rect, 0, 0, w, h);
   const bounds = sourceBounds(sourceCtx, w, h, resource);
   sprites.push({id: resource.id, source, bounds});
  }
  manifest.frames = {};
  let x = 4, y = 4, rowHeight = 0;
  for (const {id, source, bounds: [left, top, w, h]} of sprites.sort((a, b) => b.bounds[3] - a.bounds[3])) {
   if (x + w + 4 > 2048) { x = 4; y += rowHeight + 8; rowHeight = 0; }
   if (x + w + 4 > 2048 || y + h + 4 > 2048) throw Error('Пакет не помещается в атлас 2048');
   ctx.drawImage(source, left, top, w, h, x, y, w, h);
   manifest.frames[id] = {rect: [x, y, w, h], trim: [left, top], sourceSize: [source.width, source.height]};
   x += w + 8;
   rowHeight = Math.max(rowHeight, h);
  }
 }
 manifest.atlas = 'atlas.png';
 manifest.resourceCount = entries.length;
 const pack = registerPack(manifest, new URL('local/' + manifest.id + '/manifest.json', location.href));
 scene.textures.addCanvas(key, canvas);
 registerAnimationFrames(scene, pack);
 return {pack, report: {ok: true, id: pack.id, resources: entries.length, baseSprites: pack.parts?.length || 0,
  atlas: [canvas.width, canvas.height], trimPreservesPivots: true}};
}
