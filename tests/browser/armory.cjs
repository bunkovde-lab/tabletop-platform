const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

const base=process.env.FOLMER_URL||'http://127.0.0.1:8643';
const captures=process.env.FOLMER_SCREENSHOTS;

async function run() {
  if(captures)await mkdir(captures,{recursive:true});
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try{
    for(const [width,height] of [[390,740],[1366,900]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<500});
      const errors=[],requests=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>requests.push(request.url()));
      await page.route('**/vendor/phaser.min.js',async route=>{
        const response=await route.fetch();
        await route.fulfill({response, body:(await response.text())+
          '\nPhaser.Game=class extends Phaser.Game{constructor(config){super(config);window.armoryTestGame=this;}};'});
      });
      const button=name=>page.getByRole('button',{name,exact:true});
      const cap=async(name)=>{
        if(captures)await page.screenshot({path:join(captures,width+'-'+name+'.jpg'),type:'jpeg',quality:88});
      };
      await page.goto(base+'/index.html');
      await button('Новая игра').click();
      await page.locator('select[name=headVariant]').selectOption('face_soren',{force:true});
      await button('Основать компанию').click();
      await page.locator('footer [data-view=company]').click();
      await page.locator('#screen .roster-choice[data-open-hero]').first().click();
      assert.equal(await page.locator('#fighter-appearance').count(),0);
      assert.equal(await page.getByRole('heading',{name:'Характеристики',exact:true}).count(),1);
      await page.locator('[data-hero-tab=skills]').click();
      assert.equal(await page.locator('.hero-perk').count(),30);
      await page.locator('.hero-perk').first().click();
      await page.locator('#modal[open]').waitFor();
      await page.locator('#close').click();
      await page.locator('[data-hero-tab=items]').click();
      await button('К торговцу').click();

      assert.ok(await page.locator('[data-item]').count()>104);
      await page.locator('#quality').selectOption('common',{force:true});
      assert.equal(await page.locator('[data-item]').count(),52);
      await page.locator('#category').selectOption('weapon',{force:true});
      await page.locator('#compatible-only').check();
      await page.locator('[data-item=sica]').click();
      assert.match(await page.locator('#modal .armory-icon').getAttribute('style'),/--item-x:/);
      await page.getByRole('button',{name:/Купить и надеть/}).click();
      await page.locator('#category').selectOption('armor',{force:true});
      await page.locator('[data-item=quilted-vest]').click();
      await page.getByRole('button',{name:/Купить и надеть/}).click();
      await cap('shop');
      await page.locator('#category').selectOption('helmet',{force:true});
      await page.locator('[data-item=helmet-open]').click();
      assert.match(await page.locator('#modal').textContent(),/Риск получить критический удар/);
      await page.getByRole('button',{name:/Купить и надеть/}).click();
      assert.equal(await page.locator('#fighter-face').count(),0);
      await page.locator('.hero-look canvas').scrollIntoViewIfNeeded();
      await cap('helmet');
      assert.match(await page.locator('[data-slot=weapon]').textContent(),/Изогнутая сика/);
      assert.match(await page.locator('[data-slot=armor]').textContent(),/Стёганка/);
      assert.equal(await page.locator('[data-slot] .armory-icon:not(.armory-empty)').count(),4);
      await cap('hero');
      await page.goto(base+'/index.html#skills');
      await page.locator('[data-hero-tab=skills][aria-pressed=true]').waitFor();

      await page.locator('footer [data-view=arena]').click();
      await page.locator('[data-contract=practice]').click();
      await button('Начать бой').click();
      await page.waitForURL('**/battle.html');
      await page.locator('#battle-controls').waitFor({timeout:30000});
      await page.waitForFunction(()=>window.armoryTestGame?.scene.getScene('Arena').fighters[0].profile.classicArmory);
      const rig=await page.evaluate(()=>{
        const actor=window.armoryTestGame.scene.getScene('Arena').fighters[0];
        return [actor.pack.id,actor.equipment.weapon_r.id,actor.equipment.chest_armor.id,actor.equipment.shoulder_armor_l?.id||null,actor.equipment.helmet.id];
      });
      assert.deepEqual(rig,['folmer-reference-v1','armory-sica','watch_chest',null,'armory-open']);
      await page.locator('#inspect-cassius').click();
      assert.equal(await page.locator('#info-content .armory-icon').count(),3);
      await page.locator('#close-info').click();
      await cap('battle');
      assert.equal(requests.some(url=>url.includes('folmer-starter-')),false);
      assert.equal(requests.some(url=>url.includes('armory-icons.webp')),true);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
}

run().then(()=>console.log('Armory: mobile and desktop hero, quality filters, purchase, painted Classic battle and equipment icons passed.'))
  .catch(error=>{console.error(error);process.exitCode=1;});
