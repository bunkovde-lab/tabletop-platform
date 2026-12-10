const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

const base = process.env.FOLMER_URL || 'http://127.0.0.1:8643';
const captures = process.env.FOLMER_SCREENSHOTS;

async function run() {
  if (captures) await mkdir(captures, {recursive:true});
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  try {
    for (const [width,height] of [[320,568],[390,844],[430,932]]) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',response=>{if(response.status()>=400)errors.push(response.url())});
      const button = name => page.getByRole('button',{name,exact:true});
      const close = () => page.locator('#close').tap();
      const capture = name => captures&&page.screenshot({path:join(captures,width+'-'+name+'.jpg'),quality:84});

      await page.goto(base+'/index.html');
      await button('Новая игра').tap();
      await button('Основать компанию').tap();
      const start = button('Учебный бой');
      const box = await start.boundingBox();
      assert(box && box.y + box.height < height);
      assert.equal(await page.locator('.camp-faces button').count(),1);
      assert.equal(await page.locator('#day-cost').innerText(),'−13 ден.');
      await capture('camp');

      await page.locator('[data-camp-zone=training]').tap();
      const zone = page.locator('#camp-zone');
      const zoneBox = await zone.getByRole('button',{name:/Обучение/}).boundingBox();
      const screenBox = await page.locator('#screen').boundingBox();
      assert(zoneBox.y>=screenBox.y && zoneBox.y+zoneBox.height<=screenBox.y+screenBox.height);
      await page.locator('footer [data-view=school]').tap();
      await start.tap();
      await page.locator('#modal[open]').waitFor();
      assert.equal(await page.locator('#arena-fighter').count(),0);
      assert.match(await page.locator('.duel-fighter').first().innerText(),/Бренн/);
      const primaryStyle = await button('Начать бой').evaluate(node=>getComputedStyle(node).backgroundColor);
      assert.equal(primaryStyle,'rgb(180, 136, 83)');
      await capture('preparation');
      await button('Начать бой').tap();
      await page.waitForURL('**/battle.html');
      await page.waitForFunction(()=>document.querySelector('#clock').innerText!=='00:00');
      assert.equal(await page.locator('#pause').getAttribute('aria-label'),'Пауза');
      assert.doesNotMatch(await page.locator('#app .notice').innerText(),/Поединок восстановлен/);
      assert.equal(await page.locator('#f-advanced').isVisible(),false);
      const dock = await page.locator('#folmer-dock').boundingBox();
      assert(dock.height<135);
      await capture('battle');
      await button('Тактика и способности').tap();
      assert.equal(await page.locator('#f-advanced').isVisible(),true);
      await button('Свернуть тактику').tap();

      await page.reload();
      await page.locator('#battle-controls').waitFor();
      assert.equal(await page.locator('#pause').innerText(),'Продолжить');
      await page.locator('#surrender').tap();
      await page.locator('#cancel-surrender').tap();
      assert.equal(await page.locator('#pause').innerText(),'Продолжить');
      await page.locator('#surrender').tap();
      await page.locator('#confirm-surrender').tap();
      await button('В лагерь').tap();
      await page.locator('#screen[data-view=school]').waitFor();
      await button('Следующий день').tap();
      assert.equal(await page.locator('#title').innerText(),'Новый день');
      assert.match(await page.locator('#resources').innerText(),/День 2/);
      await close();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('First session at '+width+'×'+height+' PASS');
    }
  } finally { await browser.close(); }
}

run().catch(error=>{console.error(error);process.exitCode=1});
