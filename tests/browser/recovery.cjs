const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {mkdir, readFile, writeFile} = require('node:fs/promises');
const {resolve, extname, sep} = require('node:path');
const {chromium} = require('playwright');

const root = resolve('dist');
const output = resolve(process.argv[2] || 'build/recovery-browser');
const packs = {
  male: 'folmer-starter-male-v1', female: 'folmer-starter-female-v1', classic: 'folmer-reference-v1',
};
const mime = {'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.wav':'audio/wav','.ttf':'font/ttf'};

async function main() {
  await mkdir(output, {recursive:true});
  const server = createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const path = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    if (!path.startsWith(root+sep)) return res.writeHead(404).end();
    try {const bytes=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(bytes);}
    catch {res.writeHead(404).end();}
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base=process.env.FOLMER_URL?.replace(/\/$/, '') || 'http://127.0.0.1:'+server.address().port;
  let browser;
  const errors = [], cases = [];
  const measurements = [];
  async function observe(page) {
    page.on('pageerror', error=>errors.push(error.message));
    page.on('response', response=>{if(response.status()>=400) errors.push(response.status()+' '+response.url());});
    await page.route('**/vendor/phaser.min.js',async route=>{
      const response=await route.fetch();
      const body=(await response.text())+'\nPhaser.Game=class extends Phaser.Game{constructor(config){super(config);window.folmerTestGame=this;}};';
      await route.fulfill({response,body});
    });
  }
  async function measure(page,key,name) {
    const bounds=await page.evaluate(key=>{
      const {scale,scene}=window.folmerTestGame;
      const active=scene.getScene(key);
      const fighters=active.rigs||active.fighters;
      return {width:scale.width,height:scale.height,fighters:fighters.map(fighter=>{
        const images=[];
        function visit(container) {
          for(const child of container.list) {
            if(!child.visible) continue;
            if(child.list) visit(child);
            else if(child.type==='Image') images.push(child.getBounds());
          }
        }
        visit(fighter.root);
        const shield=fighter.equipment.shield?.image;
        return {
          pack:fighter.pack.id, face:fighter.sprites.head.frame.name,
          shield:shield?.visible?shield.frame.name:null,
          shieldInFront:shield?.parentContainer===fighter.root &&
            fighter.root.list.indexOf(shield)>fighter.root.list.indexOf(fighter.nodes.pelvis),
          minX:Math.round(Math.min(...images.map(box=>box.left))),
          maxX:Math.round(Math.max(...images.map(box=>box.right))),
          minY:Math.round(Math.min(...images.map(box=>box.top))),
          maxY:Math.round(Math.max(...images.map(box=>box.bottom))),
        };
      })};
    },key);
    measurements.push({name,...bounds});
    return bounds;
  }
  function assertInFrame(bounds, name) {
    for(const fighter of bounds.fighters) {
      assert.ok(fighter.minX >= 8 && fighter.maxX <= bounds.width - 8,
        name + ' horizontal bounds: ' + fighter.minX + ' to ' + fighter.maxX + ' of ' + bounds.width);
      assert.ok(fighter.minY >= 0 && fighter.maxY <= bounds.height,
        name + ' vertical bounds: ' + fighter.minY + ' to ' + fighter.maxY + ' of ' + bounds.height);
    }
  }
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    await observe(page);
    page.setDefaultTimeout(16000);
    const choose = (id, value) => page.locator('#'+id).selectOption(value,{force:true});
    const phase = async (animation,value) => {
      await choose('animation',animation);
      await page.locator('#pose-phase').evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));}, value);
      await page.waitForFunction(([motion,p])=>{const text=document.querySelector('#metrics').textContent;return text.includes(motion+' · phase '+(p/100).toFixed(2));},[animation,value]);
    };
    const slot = async id => {
      await choose('slot',id);
      return page.locator('#equipment').inputValue();
    };
    async function capture(name) {
      await page.locator('#lab canvas').screenshot({path:resolve(output,name+'.jpg'),type:'jpeg',quality:92,timeout:14000});
    }
    await page.goto(base+'/rig-lab.html');
    await page.waitForFunction(()=>{try{return JSON.parse(document.querySelector('#report').textContent).ok===true;}catch{return false;}});
    assert.equal(await page.locator('#head-variant option').count(),7);
    for (const [body,id] of Object.entries(packs)) {
      await choose('pack',id);
      await choose('profile','shield');
      for (const armor of ['','classic','watch']) {
        await choose('armor-set',armor);
        const waist=await slot('waist_armor');
        assert.equal(waist,armor==='watch'?'watch_waist':armor==='classic'?'waist':'');
        for(const [side,motion,p] of [['0','idle',48],['1','walk_forward',28],['0','horizontal',48],['1','shield_block',66]]) {
          await choose('profile',!armor && motion==='idle'?'unarmed':'shield');
          await choose('side',side);
          await phase(motion,p);
          const suffix=body+'-'+(armor||'bare')+'-'+motion;
          const bounds=await measure(page,'lab',suffix);
          assert.equal(bounds.fighters[0].pack,id);
          assertInFrame(bounds,suffix);
          if(motion==='idle'||armor) await capture(suffix);
          cases.push({body,armor:armor||'bare',motion,side,phase:p});
        }
      }
      await choose('armor-set','watch');
      await page.locator('#remove-waist').click();
      assert.equal(await page.locator('#slot').inputValue(),'waist_armor');
      assert.equal(await page.locator('#equipment').inputValue(),'');
      await choose('armor-set','');
    }
    await choose('pack',packs.classic);
    await choose('armor-set','classic');
    async function equip(id,item) {
      await slot(id);
      await choose('equipment',item);
      await page.locator('#equip').click();
      assert.equal(await slot(id),item);
    }
    await equip('chest_armor','watch_chest');
    await equip('shoulder_armor_l','watch_shoulder');
    await equip('shin_armor_l','watch_greave');
    assert.equal(await slot('waist_armor'),'waist');
    assert.equal(await slot('shin_armor_r'),'greave');
    await choose('profile','shield');
    await choose('side','0');
    await phase('idle',48);
    assert.equal((await measure(page,'lab','mixed-with-shield')).fighters[0].shieldInFront,true);
    await capture('mixed-with-shield');
    await page.locator('#remove-waist').click();
    assert.equal(await slot('waist_armor'),'');
    assert.equal(await slot('chest_armor'),'watch_chest');
    await capture('mixed-without-waist');
    for(const motion of ['horizontal','shield_block','walk_forward','fall']) {
      for(const percent of [12,48,85]) {
        await phase(motion,percent);
        const name=motion+'-'+percent;
        assertInFrame(await measure(page,'lab',name),name);
        await capture(name);
      }
    }
    if(!process.env.FOLMER_URL) {
      assert.equal((await page.request.get(base+'/anim-001-designer-kit-v1.1.zip')).ok(),true);
    }
    await choose('pack',packs.male);
    await choose('armor-set','');
    await choose('profile','unarmed');
    await choose('side','0');
    await phase('idle',48);
    const headIds=await page.locator('#head-variant option').evaluateAll(options=>options.map(o=>o.value).filter(Boolean));
    for(const id of headIds) {
      await choose('head-variant',id);
      assert.match(await page.locator('#active-part').textContent(),new RegExp(id+'$'));
      await capture('face-'+id);
    }
    for(const [label,viewport,hasTouch] of [
      ['desktop',{width:1440,height:900},false],
      ['tablet-landscape',{width:1024,height:768},true],
      ['tablet-portrait',{width:768,height:1024},true],
    ]) {
      const game=await browser.newPage({viewport,hasTouch});
      await observe(game);
      if(hasTouch) {
        await game.goto(base+'/rig-lab.html?pack=folmer-reference-v1&armor=watch');
        await game.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('base resources'));
        await game.locator('#animation').selectOption('horizontal');
        await game.locator('#pose-phase').fill('48');
        await game.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('horizontal · phase 0.48'));
        assertInFrame(await measure(game,'lab',label+'-lab'),label+'-lab');
        await game.screenshot({path:resolve(output,label+'-lab.jpg'),type:'jpeg',quality:87});
      }
      await game.goto(base+'/index.html');
      await game.getByRole('button',{name:'Новая игра'}).click();
      await game.locator('select[name=headVariant]').selectOption('face_merek',{force:true});
      await game.getByRole('button',{name:'Основать компанию'}).click();
      await game.locator('#screen[data-view=school]').waitFor();
      await game.goto(base+'/index.html#school');
      await game.locator('#screen[data-view=school] .camp-scene').waitFor();
      await game.locator('footer [data-view=settlement]').click();
      await game.locator('.settlement-top [data-do=settlement-map]').click();
      await game.locator('.campaign-map-stage').waitFor();
      await game.locator('.campaign-map-stage img').first().evaluate(img=>img.decode());
      await game.locator('footer [data-view=company]').click();
      await game.locator('#screen .roster-choice[data-open-hero]').first().click();
      await game.locator('#screen[data-view=gear] canvas').first().waitFor();
      await game.locator('[data-hero-tab=items]').click();
      assert.equal(await game.locator('#fighter-face').count(),0);
      await game.reload();
      await game.locator('#screen[data-view=gear] canvas').first().waitFor();
      assert.equal(await game.evaluate(()=>JSON.parse(localStorage.getItem('lanista-school-v2')).roster[0].headVariant),'face_merek');
      await game.evaluate(async()=>{
        const {School,SAVE_KEY}=await import('./school.js');
        const school=new School(JSON.parse(localStorage.getItem(SAVE_KEY)));
        school.equip('g1','armor',school.buy('armor-1').id);
        school.equip('g1','offhand',school.buy('buckler').id);
        localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));
      });
      await game.reload();
      await game.locator('#screen[data-view=gear] canvas').first().waitFor();
      const settlement=game.locator('footer [data-view=settlement]');
      await settlement.click();
      await game.locator('.settlement-screen').waitFor();
      assert.equal(await game.locator('.settlement-service').count(),9);
      await game.locator('.settlement-service[data-do=settlement-market]').click();
      assert.equal(await game.locator('#fighter-face').count(),0);
      assert.equal(await game.evaluate(()=>JSON.parse(localStorage.getItem('lanista-school-v2')).roster[0].headVariant),'face_merek');
      await settlement.click();
      await game.locator('.settlement-service[data-do=arena]').click();
      await game.locator('button[data-contract=practice]').click();
      await game.locator('#actions').getByRole('button',{name:'Начать бой'}).click();
      await game.waitForURL('**/battle.html');
      await game.locator('#battle-controls').waitFor();
      await game.evaluate(async()=>{
        const {SAVE_KEY}=await import('./school.js');
        const {Duel}=await import('./folmer-combat.js');
        const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
        const pending=saved.pendingBattle;
        const duel=new Duel(pending.seed,pending.profiles);
        duel.start();
        duel.paused=true;
        duel.fighters[0].x=270;
        duel.fighters[1].x=1330;
        pending.checkpoint=duel.snapshot();
        localStorage.setItem(SAVE_KEY,JSON.stringify(saved));
      });
      await game.reload();
      await game.locator('#battle-controls').waitFor();
      await game.locator('#stage canvas').waitFor();
      const bounds=await measure(game,'Arena',label+'-battle');
      assert.equal(bounds.fighters[0].face,'face_merek');
      assert.equal(bounds.fighters[0].shield,'buckler');
      assert.equal(bounds.fighters[0].shieldInFront,true);
      assertInFrame(bounds,label+'-battle');
      assert.ok(await game.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await game.screenshot({path:resolve(output,label+'-battle.jpg'),type:'jpeg',quality:87});
      await game.close();
    }
    assert.deepEqual(errors,[]);
    await writeFile(resolve(output,'cases.json'),JSON.stringify({cases,measurements,errors},null,2));
    console.log(`${cases.length} rendered configurations, three bodies, two armor sets, six heads, mixed armor, four motions in three phases, removable waist and game on PC/tablet. Browser errors: ${errors.length}`);
  } finally {
    await writeFile(resolve(output,'measurements.json'),JSON.stringify({measurements,errors},null,2));
    await browser?.close();
    server.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
