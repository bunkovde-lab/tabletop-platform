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
      const choose = async (id,value) => {
        const select = page.locator('#'+id);
        const index = await select.evaluate((field,value)=>Array.from(field.options).findIndex(option=>option.value===value),value);
        assert.notEqual(index,-1);
        assert.equal(await select.isVisible(),false);
        const picker = page.locator('#'+id+' + .game-picker');
        await picker.locator('summary').tap();
        await picker.locator('[data-option-index="'+index+'"]').tap();
        assert.equal(await select.inputValue(),value);
      };
      const close = () => page.locator('#close').tap();
      const navigate = async name => {
        const section = page.locator('button[data-view='+(['map','contracts'].includes(name)?'settlement':name)+']');
        await section.tap();
        if(name==='map'){await screen('settlement').waitFor();await page.locator('.settlement-top [data-do=settlement-map]').tap();}
        if(name==='contracts'){await screen('settlement').waitFor();await page.locator('.local-pin[data-local-service=jobs]').tap();}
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
        await page.route(/\/sample\.js\?v=/,async route=>{await hold;await route.continue();});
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
      await screen('school').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const header = await inFrame(page.locator('body>header'));
      const footer = await inFrame(page.locator('body>footer'));
      assert.ok(header.height<=105&&footer.height<=70,JSON.stringify({width,header,footer}));
      assert.equal(await page.locator('.camp-faces button').count(),1);
      assert.equal(await page.locator('#day-cost').textContent(),'−13 ден.');
      await page.locator('.camp-primary').tap();
      assert.equal(await page.locator('#title').textContent(),'Учебный круг');
      assert.equal(await page.locator('#arena-fighter').count(),0);
      await close();

      // Exercise selector, training fallback and skill rewards on an existing two-person company.
      await page.evaluate(async()=>{
        const {School,SAVE_KEY}=await import('./school.js');
        const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
        saved.roster.push(new School().state.roster[1]);
        localStorage.setItem(SAVE_KEY,JSON.stringify(saved));
      });
      await page.reload();
      await screen('school').waitFor();
      assert.equal(await page.locator('.camp-faces button').count(),2);
      await page.locator('.camp-alert [data-extra=event]').tap();
      await page.locator('#modal[open]').waitFor();
      await close();

      await navigate('settlement');
      assert.equal(await page.locator('.local-plan').count(),1);
      assert.equal(await page.locator('.settlement-service-grid,.settlement-roster').count(),0);
      assert.equal(await page.locator('.local-pin').count(),9);
      assert.equal(await page.locator('header [data-view=journal]').count(),1);
      await navigate('map');
      if (width <= 720) {
        await choose('map-point','lyssa');
        assert.equal(await page.locator('[data-map-select=lyssa]').getAttribute('aria-pressed'),'true');
        await choose('map-point','aurelia');
        await page.locator('.phone-enter-town').tap();
        await screen('settlement').waitFor();
      } else await navigate('settlement');
      await page.locator('.local-pin[data-extra=council]').tap();
      await page.getByRole('heading',{name:'Дела компании',exact:true}).waitFor();
      const color = await page.locator('#modal').evaluate(node=>getComputedStyle(node).backgroundImage);
      if(width<height)assert.equal(color,'none');
      else assert.match(color,/camp-ui\/panel\.webp/);
      await capture('council');
      await close();

      await navigate('company');
      const roster = screen('company').locator('.roster-choice');
      assert.equal(await roster.count(),2);
      assert.equal(await screen('company').locator('canvas:not(.fighter-portrait)').count(),0);
      assert.match(await screen('company').locator('.company-member').evaluate(node=>getComputedStyle(node).backgroundColor),/rgb\((40, 34, 30|33, 25, 20|35, 28, 22)\)/);
      const contrast = await roster.first().locator('canvas').evaluate(node=>
        node.getContext('2d').getImageData(0,0,node.width,node.height).data.some((value,index)=>index%4===3&&value>200));
      assert.equal(contrast,true);
      await capture('roster');
      assert.equal(await page.locator('footer > button').count(),5);
      assert.equal(await page.locator('footer > #day').isVisible(),true);
      assert.equal(await page.locator('#sections-toggle,footer [data-view=contracts]').count(),0);
      assert.equal(await page.locator('footer [data-view=gear], footer [data-view=skills]').count(),0);
      await roster.last().tap();
      await screen('gear').waitFor();
      assert.equal(await page.locator('footer [data-view=company]').getAttribute('aria-current'),'page');
      await page.getByRole('button',{name:'Назад к отряду'}).tap();
      await screen('company').waitFor();
      assert.equal(await roster.last().getAttribute('aria-pressed'),'true');
      await roster.last().tap();
      await screen('gear').waitFor();
      assert.equal(await screen('gear').locator('h1').textContent(),'Корен');
      assert.equal(await screen('gear').locator('select#fighter-select, canvas:not(.fighter-portrait)').count(),0);
      await screen('gear').locator('.roster-choice').first().tap();
      assert.equal(await screen('gear').locator('h1').textContent(),'Бренн');
      assert.equal(await page.evaluate(()=>localStorage.getItem('sample-selected')),'g1');
      await capture('hero-portraits');
      assert.equal(await page.getByRole('progressbar',{name:'Здоровье',exact:true}).count(),1);
      assert.equal(await page.getByRole('progressbar',{name:'Выносливость на старте боя',exact:true}).getAttribute('value'),'100');
      if (width===320) {
        await page.locator('[data-do=train]').tap();
        await choose('training-stat','breath');
        await page.locator('#training-stat + .game-picker summary').tap();
        await inFrame(page.locator('#close'));
        await capture('training');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#modal').evaluate(dialog=>dialog.open),true);
        await page.getByRole('button',{name:/Назначить обучение/}).tap();
        assert.match(await screen('gear').textContent(),/Обучение · Дыхание/);
        await screen('gear').evaluate(node=>document.documentElement.style.setProperty('--ui','1.3'));
      }
      await page.locator('[data-hero-tab=skills]').tap();
      assert.equal(await page.locator('.perk-path:visible').count(),4);
      assert.equal(await page.locator('.hero-perk').count(),30);
      const symbols = await page.locator('.hero-perk .perk-crest > svg use').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
      assert.equal(new Set(symbols).size,30);
      await page.waitForFunction(()=>document.querySelector('[data-perk="edge-read"] .perk-crest > svg use').getBBox().width>0);
      assert.equal(await page.locator('[data-perk-state=available]').count(),0);
      await page.locator('[data-perk=edge-tempo]').tap();
      assert.match(await page.locator('#modal').textContent(),/Изучить «Чтение дистанции»/);
      await page.locator('#modal[open]').waitFor();
      await close();
      await screen('gear').evaluate(node=>node.scrollTop=0);
      await capture('skills');
      assert.equal(await screen('gear').locator('canvas:not(.fighter-portrait)').count(),0);
      await page.locator('[data-hero-tab=items]').tap();
      assert.equal(await screen('gear').locator('.hero-look canvas:not(.fighter-portrait)').count(),1);
      assert.equal(await screen('gear').locator('#fighter-face').count(),0);
      await inFrame(page.locator('[data-slot=offhand]'));
      await page.locator('[data-slot=offhand]').tap();
      await close();

      for (const [view, panel] of [['journal','.alpha-journal .alpha-panel'],['school','.camp-zone'],['contracts','.world-job']]) {
        await navigate(view);
        await screen(view).locator(panel).first().waitFor();
      }
      await navigate('arena');
      const choices = screen('arena').locator('.arena-roster .roster-choice');
      assert.equal(await choices.count(),2);
      assert.match(await choices.first().textContent(),/Сила .*Техника/);
      assert.match(await choices.first().textContent(),/Здоровье [0-9]+\/[0-9]+/);
      assert.equal(await choices.first().locator('progress').getAttribute('max'),'106');
      assert.equal(await choices.first().locator('.arena-roster-status').getAttribute('data-ready'),String(width!==320));
      if(width===320)assert.match(await choices.first().locator('.arena-roster-status').textContent(),/Обучение · Дыхание/);
      const portraits = screen('arena').locator('.arena-offer canvas');
      assert.equal(await portraits.count(),5);
      for (const portrait of await portraits.all()) {
        const {width, facing} = await portrait.evaluate(node=>({
          width:node.getBoundingClientRect().width,facing:new DOMMatrix(getComputedStyle(node).transform).a,
        }));
        assert.ok(width<=50);
        assert.equal(facing,-1);
      }
      const offer = screen('arena').locator('[data-contract=practice]');
      assert.match(await offer.textContent(),/Ардт[\s\S]*Здоровье.*Сила.*Техника/);
      await capture('arena-board');
      await offer.tap();
      const modal = page.locator('#modal[open]');
      await inFrame(modal);
      await inFrame(page.locator('#title'));
      await inFrame(page.locator('#close'));
      await inFrame(page.locator('.duel-enemy'));
      assert.equal(await modal.locator('.duel-enemy canvas').evaluate(node=>new DOMMatrix(getComputedStyle(node).transform).a),-1);
      await inFrame(page.locator('#actions button'));
      const overflow = await page.locator('#content').evaluate(node=>node.scrollWidth-node.clientWidth);
      assert.equal(overflow,0);
      if (width===320) {
        assert.equal(await page.getByRole('button',{name:'Начать бой',exact:true}).isDisabled(),true);
        const alternative = await page.locator('#arena-fighter').evaluate(select=>select.options[1].value);
        await choose('arena-fighter',alternative);
        assert.equal(await page.getByRole('button',{name:'Начать бой',exact:true}).isEnabled(),true);
      }
      await capture('preparation');
      await page.getByRole('button',{name:'Начать бой',exact:true}).tap();
      await page.waitForURL('**/battle.html');
      await page.locator('#battle-controls').waitFor({timeout:30000});
      const dock = await inFrame(page.locator('#folmer-dock'));
      if(width<height){
        assert.ok(dock.height<135,'expanded controls should stay folded in portrait');
        await page.locator('#f-toggle').tap();
        assert.equal(await page.locator('#f-toggle').getAttribute('aria-expanded'),'true');
        await page.locator('[data-tactic=target][data-value=body]').waitFor({state:'visible'});
        await page.locator('#f-toggle').tap();
      }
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
      await screen('school').waitFor();
      if(width === 430) {
        await page.evaluate(async()=>{
          const {School,SAVE_KEY}=await import('./school.js');
          const {Duel}=await import('./folmer-combat.js');
          const school=new School(JSON.parse(localStorage.getItem(SAVE_KEY)));
          const fighter=school.fighter('g2');
          fighter.xp=school.xpGoal(fighter)-1;
          school.begin(fighter.id,'duel');
          const pending=school.state.pendingBattle;
          const duel=new Duel(pending.seed,pending.profiles);
          duel.start();
          duel.time=4;
          duel.finish(0,'submission');
          pending.checkpoint=duel.snapshot();
          localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));
        });
        await page.goto(base+'/battle.html');
        await page.locator('#result-skills').tap();
        await page.waitForURL('**/index.html#skills');
        await screen('gear').waitFor();
        assert.equal(await screen('gear').locator('h1').textContent(),'Корен');
        const root=page.locator('[data-perk=edge-read]');
        assert.equal(await root.getAttribute('data-perk-state'),'available');
        assert.equal(await page.locator('[data-perk=edge-tempo]').getAttribute('data-perk-state'),'locked');
        await page.locator('.hero-perks').evaluate(node=>node.scrollIntoView({block:'start'}));
        await capture('skills-level-up');
        await root.tap();
        assert.match(await page.locator('#modal').textContent(),/\+4% к урону/);
        await page.getByRole('button',{name:'Изучить · 1 очко',exact:true}).tap();
        assert.equal(await root.getAttribute('data-perk-state'),'learned');
        assert.equal(await page.locator('[data-perk=wall-base]').getAttribute('data-perk-state'),'locked');
        await page.reload();
        await root.waitFor();
        assert.equal(await root.getAttribute('data-perk-state'),'learned');
      }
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
