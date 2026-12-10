const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');

const base=process.env.FOLMER_URL||'http://127.0.0.1:8643';
const captures=process.env.FOLMER_SCREENSHOTS;
const sites=[
 {id:'aurelia',image:'ash-courtyard',texture:'arena',name:'Пепельный двор',contract:'duel'},
 {id:'lyssa',image:'salt-wharf',texture:'arena-lyssa',name:'Соляной причал',contract:'challenge'},
 {id:'vesper',image:'black-pass',texture:'arena-vesper',name:'Чёрный перевал',contract:'champion'},
 {id:'kard',image:'kard-mill',texture:'ring-kard',name:'Мельничный двор Карда',job:'mill'},
 {id:'ford',image:'copper-ford',texture:'ring-ford',name:'Медный брод',job:'ford-debt'},
 {id:'beacon',image:'three-flames',texture:'ring-beacon',name:'Маяк Трёх Огней',job:'beacon-keeper'},
];

async function verifySite(browser,site,index){
 const viewport=index%2===0?{width:390,height:780}:{width:1366,height:900};
 const page=await browser.newPage({viewport,hasTouch:index%2===0});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
 const capture=name=>captures&&page.screenshot({path:join(captures,site.id+'-'+name+'.jpg'),type:'jpeg'});
 await page.route('**/vendor/phaser.min.js',async route=>{
  const response=await route.fetch();
  const body=(await response.text())+'\nPhaser.Game=class extends Phaser.Game{constructor(config){super(config);window.arenaTestGame=this;}};';
  await route.fulfill({response,body});
 });
 try{
  await page.goto(base+'/index.html');
  await page.evaluate(async ({id,job})=>{
   const {School,SAVE_KEY}=await import('./school.js?v=arena-season');
   const school=new School();
   school.state.fame=140;
   school.state.gold=2500;
   school.arriveWorld(id);
   if(job)school.takeWorldJob(job);
   localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));
  },site);
  await page.goto(base+'/index.html#'+(site.job?'contracts':'arena'));
  await page.reload();
  const screen=page.locator('#screen[data-view='+ (site.job?'contracts':'arena') +']');
  await screen.waitFor();
  if(site.job)await screen.locator('[data-world-action=duel][data-id='+site.job+']').click();
  else{
   const overview=screen.locator('.arena-overview');
   assert.equal(await overview.locator('h1').textContent(),site.name);
   await overview.locator('img').evaluate(img=>img.decode());
   assert.equal(await overview.locator('img').getAttribute('src'),'assets/arenas/'+site.image+'.webp');
   await capture('board');
   await overview.locator('summary').click();
   await overview.getByRole('button',{name:/Лига школ/}).click();
   const league=page.locator('#modal[open]');
   assert.match(await league.textContent(),/Победа даёт 6 очков/);
   await capture('league');
   await league.locator('#close').click();
   const card=screen.locator('[data-contract='+site.contract+']');
   assert.match(await card.textContent(),/В зачёт лиги/);
   await card.click();
  }
  const modal=page.locator('#modal[open]');
  const enemy=await modal.locator('.arena-opponent-data>strong').textContent();
  assert.match(await modal.textContent(),/Слава \d+/);
  assert.equal(await modal.locator('.duel-venue img').getAttribute('src'),'assets/arenas/'+site.image+'.webp');
  await modal.getByText('Оружие и защита',{exact:true}).click();
  assert.ok(await modal.locator('.duel-gear li').count()>0);
  assert.equal(await modal.locator('.arena-enemy-portrait canvas').evaluate(node=>new DOMMatrix(getComputedStyle(node).transform).a),-1);
  await capture('preparation');
  await modal.getByRole('button',{name:site.job?'Начать поединок':'Начать бой',exact:true}).click();
  await page.waitForURL('**/battle.html');
  await page.locator('#battle-controls').waitFor();
  assert.equal(await page.locator('#fighter-name-1').textContent(),enemy);
  const battle=await page.evaluate(async ()=>{
   const saved=JSON.parse(localStorage.getItem('lanista-school-v2')).pendingBattle;
   const {classicEquipment}=await import('./classic-loadout.js');
   const opponent=window.arenaTestGame.scene.getScene('Arena').fighters[1];
   const expectedWeapon=classicEquipment(saved.profiles[1]).weapon_r.id;
   return {
    texture:opponent.s.bg.texture.key,
    head:opponent.sprites.head.frame.name,
    weapon:opponent.equipment.weapon_r.id,
    expectedHead:saved.profiles[1].headVariant,expectedWeapon,
    facing:opponent.root.scaleX,
   };
  });
  assert.equal(battle.texture,site.texture);
  assert.equal(battle.head,battle.expectedHead);
  assert.equal(battle.weapon,battle.expectedWeapon);
  assert.ok(battle.facing<0);
  await capture('battle');
  await page.locator('#surrender').click();
  await page.locator('#confirm-surrender').click();
  await page.locator('#result-dialog').waitFor();
  assert.ok((await page.locator('#result-description').textContent()).startsWith(site.name+'.'));
  assert.deepEqual(errors,[]);
  console.log(site.name+' · '+enemy+' · '+battle.weapon+' PASS');
 }finally{await page.close();}
}

async function main(){
 if(captures)await mkdir(captures,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const [index,site] of sites.entries())await verifySite(browser,site,index);}
 finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
