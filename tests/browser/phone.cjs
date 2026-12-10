const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

const base = process.env.FOLMER_URL || 'http://127.0.0.1:8643';
const captures = process.env.FOLMER_SCREENSHOTS;

async function run() {
  if (captures) await mkdir(captures, {recursive:true});
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try {
    for (const [width,height] of [[320,568],[360,640],[390,700],[430,932],[844,390]]) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const screen = view => page.locator('#screen[data-view='+view+']');
      const close = () => page.locator('#close').tap();
      const navigate = async name => {
        const section = page.locator('footer [data-view='+name+']');
        if (!await section.isVisible()) await page.locator('#sections-toggle').tap();
        await section.tap();
        await screen(name).waitFor();
      };
      async function inFrame(locator) {
        const box = await locator.boundingBox();
        assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1,JSON.stringify({width,box}));
        return box;
      }
      async function capture(name) {
        if (captures) await page.screenshot({path:join(captures,width+'-'+name+'.jpg'),type:'jpeg'});
      }

      if (width === 390) {
        let release;
        const hold = new Promise(resolve=>release=resolve);
        await page.route('**/sample.js?v=expedition1',async route=>{await hold;await route.continue();});
        await page.goto(base+'/index.html',{waitUntil:'commit'});
        await page.locator('#campaign-loader').waitFor();
        await inFrame(page.locator('#campaign-loader'));
        await capture('arrival');
        release();
      } else await page.goto(base+'/index.html');
      await screen('menu').waitFor();
      await page.getByRole('button',{name:'Новая игра'}).tap();
      await screen('creator').waitFor();
      await page.getByRole('button',{name:'Основать компанию'}).tap();
      await screen('map').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const header = await inFrame(page.locator('body>header'));
      const footer = await inFrame(page.locator('body>footer'));
      assert.ok(header.height<=58&&footer.height<=62,JSON.stringify({width,header,footer}));
      await page.getByRole('button',{name:'Открыть событие'}).tap();
      await page.locator('#modal[open]').waitFor();
      await close();

      if (width <= 720) {
        await page.locator('#map-point').selectOption('lyssa');
        assert.equal(await page.locator('[data-map-select=lyssa]').getAttribute('aria-pressed'),'true');
        await page.locator('#map-point').selectOption('aurelia');
        await page.locator('.phone-enter-town').tap();
        await screen('settlement').waitFor();
      } else await navigate('settlement');
      await page.locator('.settlement-service[data-extra=council]').tap();
      await page.getByRole('heading',{name:'Дела компании',exact:true}).waitFor();
      const color = await page.locator('#modal').evaluate(node=>getComputedStyle(node).backgroundImage);
      assert.match(color,/43, 37, 33/);
      await capture('council');
      await close();

      await navigate('gear');
      await page.locator('[data-hero-tab=skills]').tap();
      assert.equal(await page.locator('.hero-perk-tier:visible').count(),4);
      assert.equal(await page.locator('.hero-perk').count(),30);
      await page.locator('.hero-perk:visible').last().tap();
      await page.locator('#modal[open]').waitFor();
      await close();
      await screen('gear').evaluate(node=>node.scrollTop=0);
      await capture('skills');
      await page.locator('[data-hero-tab=overview]').tap();
      await inFrame(page.locator('[data-slot=offhand]'));
      await page.locator('[data-slot=offhand]').tap();
      await close();

      await navigate('arena');
      await page.locator('[data-contract=practice]').tap();
      await page.getByRole('button',{name:'Начать бой',exact:true}).tap();
      await page.waitForURL('**/battle.html');
      await page.locator('#battle-controls').waitFor({timeout:30000});
      const dock = await inFrame(page.locator('#folmer-dock'));
      const hud = await inFrame(page.locator('.fighters-hud'));
      if (width>height) assert.ok(dock.x>=hud.x+hud.width);
      else assert.ok(dock.y>=hud.y+hud.height+85);
      await page.locator('[data-tactic=style][data-value=guard]').tap();
      assert.equal(await page.locator('[data-tactic=style][data-value=guard]').getAttribute('aria-pressed'),'true');
      await capture('battle');
      await page.locator('#surrender').tap();
      await page.locator('#confirm-surrender').tap();
      await page.locator('#result-dialog').waitFor();
      await page.locator('#close-result').tap();
      await screen('map').waitFor();
      if(width === 390) {
        await page.goto(base+'/rig-lab.html');
        await page.waitForFunction(()=>{
          try{return JSON.parse(document.querySelector('#report').textContent).ok===true;}
          catch{return false;}
        });
        const lab = await inFrame(page.locator('#lab canvas'));
        const tools = await inFrame(page.locator('aside'));
        assert.ok(lab.y+lab.height<=tools.y);
        await page.locator('#animation').selectOption('horizontal');
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().then(()=>console.log('Phone UI: compact chrome, arrival, dialogs, map, skills, equipment and real battle at five viewport sizes passed.'))
  .catch(error=>{console.error(error);process.exitCode=1;});
