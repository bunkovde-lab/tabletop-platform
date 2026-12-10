const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.FOLMER_URL||'http://127.0.0.1:8643';

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[390,740],[1366,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<500});
   const errors=[];
   p.on('pageerror',error=>errors.push(error.message));
   const button=name=>p.getByRole('button',{name,exact:true});
   await p.goto(base+'/index.html');
   await button('Новая игра').click();
   await button('Основать компанию').click();
   await p.locator('#screen[data-view=school]').waitFor();
   const screen=id=>p.locator('#screen[data-view='+id+']');
   const nav=async id=>{
    const target=p.locator('button[data-view='+(['map','contracts'].includes(id)?'settlement':id)+']');
    await target.click();if(id==='map'){await screen('settlement').waitFor();await p.locator('.settlement-top [data-do=settlement-map]').click();}if(id==='contracts'){await screen('settlement').waitFor();await p.locator('.local-pin[data-local-service=jobs]').click();}await screen(id).waitFor();
   };
   await nav('contracts');
   await p.locator('[data-world-action=accept][data-id=sealed]').click();
   await p.locator('[data-world-focus=gardens]').click();
   assert.equal(await p.locator('[data-map-select=gardens]').getAttribute('aria-pressed'),'true');
   await p.locator('.campaign-route-bar [data-map-travel=gardens]').click();
   await p.locator('#actions').getByRole('button',{name:'Отправиться'}).click();
   await screen('settlement').waitFor();
   await p.locator('.local-pin[data-local-service=jobs]').click();
   await screen('contracts').waitFor();
   await p.locator('[data-world-action=deliver][data-id=sealed]').click();
   await p.getByText('Речные Сады · выполнено 1').waitFor();
   await nav('settlement');
   await p.locator('[data-do=settlement-market]').click();
   await p.getByRole('heading',{name:'Ярмарка садов'}).waitFor();
   await nav('school');
   await p.locator('.camp-works summary').click();
   await p.locator('[data-world-action=upgrade][data-id=bunks]').click();
   if(!await p.locator('.camp-works').evaluate(node=>node.open))await p.locator('.camp-works summary').click();
   await p.getByRole('heading',{name:'Стоянка · 1/2'}).waitFor();
   await p.locator('[data-world-action=camp][data-id=rest]').click();
   await button('Подтвердить').click();
   await nav('company');
   await p.locator('#screen .roster-choice[data-open-hero]').first().click();
   await screen('gear').waitFor();
   await p.locator('[data-hero-tab=skills]').click();
   await p.locator('[data-perk=edge-tempo]').click();
   await p.locator('#modal').getByText('Изучить «Чтение дистанции»').waitFor();
   await p.locator('#close').click();
   const save=await p.evaluate(()=>JSON.parse(localStorage.getItem('lanista-school-v2')));
   assert.equal(save.world.position,'gardens');
   assert.equal(save.world.camp.bunks,1);
   assert.equal(save.world.archive[0].id,'sealed');
   await p.reload();
   await p.locator('[data-perk=edge-read]').waitFor();
   await nav('map');
   if(width<500)await p.locator('#map-point').selectOption('aurelia',{force:true});
   else await p.locator('[data-map-select=aurelia]').click();
   await p.locator('.campaign-route-bar [data-map-travel=aurelia]').click();
   await p.locator('#actions').getByRole('button',{name:'Отправиться'}).click();
   await p.locator('#modal[open]').waitFor();
   await p.locator('#actions button').last().click();
   await nav('contracts');
   await p.locator('[data-world-action=accept][data-id=guild-blade]').click();
   await p.locator('[data-world-action=duel][data-id=guild-blade]').click();
   assert.equal(await p.locator('#modal .arena-enemy-portrait canvas').evaluate(node=>new DOMMatrix(getComputedStyle(node).transform).a),-1);
   await button('Начать поединок').click();
   await p.waitForURL('**/battle.html');
   await p.locator('#battle-controls').waitFor({timeout:30000});
   await p.locator('#surrender').click();
   await p.locator('#confirm-surrender').click();
   await p.locator('#result-dialog').waitFor();
   await p.locator('#close-result').click();
   await screen('contracts').waitFor();
   await p.getByText('В работе · 0/2').waitFor();
   await p.getByText('Архив · 2').click();
   await p.getByText(/Вопрос о клейме.*провалено/).waitFor();
   assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await browser.close();}
}
run().then(()=>console.log('Expedition UI: contract, route, settlement, local stock, camp upgrade, perks and save at phone and desktop widths passed.')).catch(error=>{console.error(error);process.exitCode=1;});
