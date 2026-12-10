const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

const base = process.env.FOLMER_URL || 'http://127.0.0.1:8643';
const saveKey = 'lanista-school-v2';

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const [width,height,hasTouch] of [[1366,900,false],[1024,768,true],[768,1024,true],[390,844,true]]) {
      const context = await browser.newContext({viewport:{width,height},hasTouch});
      const page = await context.newPage();
      const errors = [];
      async function capture(name) {
        if(!process.env.FOLMER_SCREENSHOTS)return;
        await mkdir(process.env.FOLMER_SCREENSHOTS,{recursive:true});
        await page.screenshot({path:join(process.env.FOLMER_SCREENSHOTS, width+'-'+name+'.png')});
      }
      page.on('pageerror', error => errors.push(String(error)));
      page.on('response', response => {
        if(response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.url());
      });
      const screen = view => page.locator('#screen[data-view='+view+']');
      const nav = view => page.locator('button[data-view='+(view==='map'?'settlement':view)+']');
      const openSection = async view => {
        if (!await nav(view).isVisible()) await page.locator('#sections-toggle').click();
        await nav(view).click();
        if(view==='map'){await screen('settlement').waitFor();await page.locator('.settlement-top [data-do=settlement-map]').click();}
      };
      const button = name => page.getByRole('button', {name,exact:true});
      const readSave = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
      const checkWidth = async () => {
        assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true);
      };
      await page.goto(base+'/index.html');
      await screen('menu').waitFor();
      assert.equal(await readSave(), null);
      await capture('menu');
      await button('Новая игра').click();
      const form = page.locator('#company-creator');
      await form.getByLabel('Имя').fill('Ильва <Рельма>');
      await form.locator('select[name=origin]').selectOption('pit',{force:true});
      await form.locator('select[name=headVariant]').selectOption('face_runa',{force:true});
      await checkWidth();
      await capture('creator');
      await button('Основать компанию').click();
      await screen('school').waitFor();
      await checkWidth();
      await capture('camp-hub');
      await openSection('map');
      await screen('map').waitFor();
      await capture('map');
      assert.equal((await readSave()).roster[0].name, 'Ильва <Рельма>');
      await nav('company').click();
      assert.match(await screen('company').textContent(), /Жалование 12/);
      await openSection('school');
      await screen('school').getByRole('heading',{name:'Лагерь компании'}).waitFor();
      await screen('school').locator('[data-camp-zone=ritual]').first().click();
      await screen('school').getByRole('button',{name:'Магия и мутации'}).click();
      assert.equal(await page.locator('#f-blood').isDisabled(),true);
      await page.locator('[data-manual=blood]').click();
      await page.locator('#f-blood').check();
      await button('Сохранить настройки боя').click();
      assert.equal((await readSave()).roster[0].folmer.blood,true);
      await openSection('journal');
      await screen('journal').getByRole('heading',{name:'Журнал компании'}).waitFor();
      await checkWidth();
      await openSection('settlement');
      await screen('settlement').waitFor();
      await page.locator('.settlement-service[data-do="settlement-market"]').click();
      await page.locator('button[data-item="sword-1"][data-quality="common"]').click();
      await page.getByRole('button',{name:/Купить и надеть/}).click();
      assert.ok((await readSave()).roster[0].equipment.weapon);
      if (width <= 1024) {
        assert.deepEqual(errors, []);
        await context.close();
        continue;
      }
      await openSection('settlement');
      await page.locator('.settlement-service[data-do="arena"]').click();
      await page.locator('[data-contract="practice"]').click();
      await button('Начать бой').click();
      await page.waitForURL('**/battle.html');
      await page.locator('#battle-controls').waitFor({timeout:30000});
      if (await page.locator('#pause').getAttribute('aria-label') === 'Продолжить бой') await page.locator('#pause').click();
      await page.locator('#speed').click();
      await page.locator('[data-tactic="style"][data-value="attack"]').click();
      await page.locator('#result-dialog').waitFor({timeout:90000});
      const settled = await readSave();
      assert.equal(settled.pendingBattle, null);
      assert.ok(settled.lastResult.income > 0);
      assert.equal(settled.lastResult.name, 'Ильва <Рельма>');
      assert.ok(settled.lastResult.wear.length > 0);
      await capture('result');
      await page.locator('#close-result').click();
      await screen('school').waitFor();
      await page.reload();
      await screen('school').waitFor();
      assert.equal((await readSave()).gold, settled.gold);
      if(!await page.locator('#day').isVisible())await page.locator('#sections-toggle').click();
      await page.locator('#day').click();
      await page.locator('#modal[open]').waitFor();
      assert.match(await page.locator('#content').textContent(), /Жалование/);
      await page.locator('#close').click();
      await openSection('journal');
      assert.match(await screen('journal').textContent(), /Жалование/);
      await page.locator('#system').click();
      await button('Новая игра').click();
      await page.locator('#company-creator').getByLabel('Имя').fill('Аста');
      await button('Основать компанию').click();
      await button('Начать').click();
      await screen('school').waitFor();
      assert.equal((await readSave()).roster[0].name, 'Аста');
      await page.locator('#system').click();
      await page.reload();
      await screen('menu').waitFor();
      await button('Восстановить предыдущую кампанию').click();
      await button('Восстановить').click();
      await screen('school').waitFor();
      assert.equal((await readSave()).roster[0].name, 'Ильва <Рельма>');
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

run().then(()=>console.log('Browser: new game, character, layout, town merchant, real Phaser battle, one payout, payroll and save restore passed.'))
  .catch(error=>{console.error(error);process.exitCode=1});
