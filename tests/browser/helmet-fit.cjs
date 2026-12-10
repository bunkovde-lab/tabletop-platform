const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

async function run() {
 const captures = process.env.FOLMER_SCREENSHOTS;
 if (captures) await mkdir(captures, {recursive:true});
 const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 });
 try {
  const page = await browser.newPage({viewport:{width:390,height:740}, hasTouch:true, isMobile:true});
  await page.goto((process.env.FOLMER_URL || 'http://127.0.0.1:8643') + '/index.html');
  await page.getByRole('button', {name:'Новая игра',exact:true}).waitFor();
  const errors = await page.evaluate(async () => {
   const {drawPreview, drawPortrait, preparePreviews} = await import('./animation/canvas-preview.js?v=helmet-fit1');
   const {library} = await import('./animation/library.js?v=classic-armory');
   const {CATALOG} = await import('./shop.js');
   await preparePreviews();
   const faces = [undefined, ...library.heads.keys()];
   const helmets = CATALOG.filter(item => item.slot === 'helmet');
   if (faces.length !== 7 || helmets.length !== 5) throw Error('Unexpected classic catalog size');

   const matrix = document.createElement('section');
   Object.assign(matrix.style, {
    background:'#28201c', color:'#e9dcc3', display:'grid',
    gridTemplateColumns:'repeat(7, 1fr)', gap:'8px', padding:'12px', font:'14px system-ui'
   });
   matrix.id = 'helmet-check';
   const result = [];
   for (const helmet of helmets) for (const headVariant of faces) {
    const portrait = document.createElement('canvas');
    portrait.width = portrait.height = 176;
    portrait.style.width = '100%';
    for (const facing of [1, -1]) {
     drawPortrait(portrait, {headVariant, visualEquipment:{helmet}}, undefined, facing);
     const {data} = portrait.getContext('2d').getImageData(0, 0, 176, 176);
     const alpha = (x, y) => data[(y * 176 + x) * 4 + 3];
     if (!data.some((value, index) => index % 4 === 3 && value > 200) ||
      Array.from({length:176}, (_, i) => i).some(i =>
       alpha(i, 0) || alpha(i, 175) || alpha(0, i) || alpha(175, i))) {
      result.push([helmet.id, headVariant, facing]);
     }
    }
    drawPortrait(portrait, {headVariant, visualEquipment:{helmet}});
    const cell = document.createElement('div');
    cell.append(portrait, helmet.name);
    matrix.append(cell);
   }

   const full = document.createElement('canvas');
   full.width = 400;
   full.height = 500;
   const context = full.getContext('2d');
   const actualDraw = context.drawImage.bind(context);
   const resource = id => library.sharedResources.get(id) || library.packs.get(library.defaultPack).resources.get(id);
   const frameKey = part => library.packs.get(part.packId).frames[part.id].rect.join(',');
   const chest = frameKey(resource('chest'));
   const arm = frameKey(library.packs.get(library.defaultPack).byAnatomy.get('forearm'));
   const seen = [];
   context.drawImage = (source, ...args) => {
    seen.push(args.slice(0, 4).join(','));
    actualDraw(source, ...args);
   };
   const armor = {...CATALOG.find(item => item.id === 'armor-2'),finish:'steel'};
   drawPreview(full, {
    role:'murmillo', headVariant:'face_soren',
    visualEquipment:{armor, helmet:helmets[0], legs:CATALOG.find(item => item.id === 'greaves-leather')}
   });
   if (seen.indexOf(chest) < 0 || seen.lastIndexOf(arm) <= seen.indexOf(chest)) {
    result.push('Front forearm must be drawn after chest armor');
   }
   document.body.replaceChildren(matrix);
   return result;
  });
  if (captures) {
   await page.setViewportSize({width:900,height:900});
   await page.locator('#helmet-check').screenshot({path:join(captures,'classic-helmets.jpg'),quality:83});
  }
  assert.deepEqual(errors, []);
  await page.evaluate(async () => {
   const {School, SAVE_KEY} = await import('./school.js');
   const school = new School();
   const fighter = school.state.roster[0];
   fighter.headVariant = 'face_soren';
   for (const [slot, catalogId] of [
    ['weapon','sword-1'], ['armor','armor-2'], ['helmet','helmet-open'], ['legs','greaves-leather']
   ]) {
    const id = 'item' + (++school.state.sequence);
    school.state.inventory.push({id, catalogId, quality:'common', condition:100});
    fighter.equipment[slot] = id;
   }
   localStorage.setItem(SAVE_KEY, JSON.stringify(school.export()));
  });
  await page.setViewportSize({width:390,height:740});
  await page.goto(new URL('index.html#gear-items', page.url()).href);
  await page.reload();
  const hero = page.locator('.hero-look canvas');
  await hero.waitFor();
  await page.waitForFunction(() => {
   const canvas = document.querySelector('.hero-look canvas');
   return canvas?.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    .some((value,i) => i % 4 === 3 && value > 200);
  });
  await hero.scrollIntoViewIfNeeded();
  assert.match(await page.locator('[data-slot=armor]').textContent(), /Стальной наплечник/);
  assert.match(await page.locator('[data-slot=helmet]').textContent(), /Открытый шлем/);
  if (captures) await page.screenshot({path:join(captures,'brenn-inventory.jpg'),quality:85});

  await page.route('**/vendor/phaser.min.js', async route => {
   const response = await route.fetch();
   await route.fulfill({response, body:(await response.text()) +
    '\nPhaser.Game=class extends Phaser.Game{constructor(config){super(config);window.helmetTestGame=this;}};'});
  });
  await page.evaluate(async () => {
   const {School, SAVE_KEY} = await import('./school.js');
   const school = new School(JSON.parse(localStorage.getItem(SAVE_KEY)));
   school.begin(school.state.roster[0].id, 'practice');
   localStorage.setItem(SAVE_KEY, JSON.stringify(school.export()));
  });
  await page.goto(new URL('battle.html', page.url()).href);
  await page.waitForFunction(() => window.helmetTestGame?.scene.getScene('Arena')?.fighters?.[0]?.equipment.helmet);
  const battleHelmets = await page.evaluate(async () => {
   const {CATALOG} = await import('./shop.js');
   const actor = window.helmetTestGame.scene.getScene('Arena').fighters[0];
   return CATALOG.filter(item => item.slot === 'helmet').map(helmet => {
    actor.profile.visualEquipment.helmet = helmet;
    actor.setLoadout(actor.profile.visualEquipment);
    const armor = actor.equipment.helmet;
    return [armor.id, armor.image.scaleX > .5, armor.image.scaleY > .5, actor.sprites.head.visible];
   });
  });
  assert.deepEqual(battleHelmets, [
   ['armory-open',true,true,true], ['helmet',true,true,false], ['armory-open',true,true,true],
   ['watch_helmet',true,true,false], ['helmet',true,true,false]
  ]);
 } finally {
  await browser.close();
 }
}

run().then(() => console.log('Classic helmets: five items on seven heads in both directions, front arm layered above torso.'))
 .catch(error => {console.error(error); process.exitCode = 1;});
