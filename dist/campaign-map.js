import {ARENAS} from './journey.js';

const ASSET='assets/campaign-ui/';
const positions={aurelia:[50,68,'marker-arena'],lyssa:[23,26,'marker-bridge'],vesper:[77,26,'marker-fort']};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>String(n)+' ден.';
const icon=name=>'<img class="campaign-icon" src="'+ASSET+name+'.webp" alt="">';

export function routeStatus(school,id){
 const a=ARENAS.find(a=>a.id===id);
 if(!a)return {allowed:false,reason:'Площадка не найдена.',current:false};
 const s=school.state,current=s.circuit.location===id,upkeep=school.upkeep(),total=a.fare+upkeep;
 let reason='';
 if(s.pendingBattle)reason='Сначала завершите бой.';
 else if(current)reason='Вы уже здесь.';
 else if(s.fame<a.fame)reason='Нужно '+a.fame+' славы.';
 // JourneyMethods.travel permits a free return even when upkeep cannot be paid.
 else if(a.fare&&s.gold<total)reason='Не хватает '+(total-s.gold)+' ден. на дорогу и содержание.';
 return {arena:a,current,allowed:!reason,reason,upkeep,total,freeReturn:!a.fare&&s.gold<upkeep};
}

function lines(current,chosen){
 const p=positions[current],q=positions[chosen];
 const all=[['aurelia','lyssa'],['lyssa','vesper'],['vesper','aurelia']];
 return '<svg class="campaign-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
 all.map(([a,b])=>'<line x1="'+positions[a][0]+'" y1="'+positions[a][1]+'" x2="'+positions[b][0]+'" y2="'+positions[b][1]+'"/>').join('')+
 (current!==chosen?'<line class="route-active" x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'"/>':'')+'</svg>';
}

export function campaignMapView({school,chosen,selected,canvas,zoom=1}){
 const s=school.state,current=s.circuit.location,choice=ARENAS.find(a=>a.id===chosen)||school.currentArena();
 const status=routeStatus(school,choice.id);
 const where=school.currentArena();
 const mapZoom=Math.max(1,Math.min(2,Number(zoom)||1));
 const marker=a=>{
  const [x,y,art]=positions[a.id],here=current===a.id,active=choice.id===a.id,locked=s.fame<a.fame;
  return '<button type="button" class="campaign-map-marker'+(here?' here':'')+(locked?' locked-venue':'')+'" data-map-select="'+a.id+'" style="left:'+x+'%;top:'+y+'%" aria-pressed="'+active+'"><img src="'+ASSET+art+'.webp" alt=""><span>'+escape(a.name)+'</span><small>'+ (here?'Вы здесь':locked?'Нужно славы '+a.fame:'Доступна')+'</small></button>';
 };
 const roster=s.roster.map(f=>{
  const max=school.maxHp(f),hp=Math.ceil(f.hp),pct=Math.min(100,Math.max(0,100*f.hp/Math.max(1,max)));
  return '<button type="button" class="campaign-roster-card" data-select="'+escape(f.id)+'" aria-pressed="'+(selected===f.id)+'"><div class="campaign-portrait">'+canvas(f)+'</div><div class="campaign-roster-data"><strong>'+escape(f.name)+'</strong><small>Ур. '+escape(f.level)+'</small><div class="campaign-health" role="progressbar" aria-label="Здоровье" aria-valuenow="'+hp+'" aria-valuemax="'+max+'" aria-valuemin="0"><i style="width:'+pct+'%"></i></div><small>'+hp+' / '+max+' · '+escape(school.status(f))+'</small></div></button>';
 }).join('');
 const primary=status.current?'<button class="campaign-button primary" data-do="arena">'+icon('icon-arena')+'Открыть афишу</button>':'<button class="campaign-button primary" data-map-travel="'+choice.id+'"'+(status.allowed?'':' disabled')+'>'+icon('icon-map')+'Отправиться</button>';
 const local=status.current?'<button class="campaign-button" data-do="clinic">'+icon('icon-health')+'Лечебница</button><button class="campaign-button" data-do="gear">'+icon('icon-character')+'Снаряжение</button><button class="campaign-button" data-extra="council">'+icon('icon-contract')+'Дела убежища</button>':'';
 return '<section class="campaign-map" aria-label="Карта гастролей">'+
 '<aside class="campaign-panel campaign-location"><div class="campaign-panel-kicker">'+escape(choice.tag)+'</div><h1>'+escape(choice.name)+'</h1><img class="campaign-location-art" src="assets/'+escape(choice.image)+'" alt="Вид арены"><p>'+escape(choice.brief)+'</p><p class="campaign-rule"><strong>'+escape(choice.condition)+'</strong><br>'+escape(choice.rule)+'</p><div class="campaign-location-actions">'+primary+local+'</div></aside>'+
 '<section class="campaign-center campaign-panel"><div class="campaign-map-heading"><div><h2>Карта гастролей</h2><small>Схема действующих площадок · не географический масштаб</small></div><div class="campaign-zoom"><button data-map-zoom="-1" aria-label="Уменьшить карту"'+(mapZoom===1?' disabled':'')+'>−</button><span>'+Math.round(mapZoom*100)+'%</span><button data-map-zoom="1" aria-label="Увеличить карту"'+(mapZoom===2?' disabled':'')+'>+</button></div></div>'+
 '<div class="campaign-map-viewport" tabindex="0" aria-label="Площадки и маршруты"><div class="campaign-map-stage" style="--map-zoom:'+mapZoom+'">'+
 '<img class="campaign-map-compass" src="'+ASSET+'compass.webp" alt="">'+lines(current,choice.id)+ARENAS.map(marker).join('')+'</div></div>'+
 '<div class="campaign-route-bar" aria-live="polite"><div>'+icon('icon-map')+'<span><strong>'+escape(where.name)+(status.current?'':' → '+escape(choice.name))+'</strong><small>'+ (status.current?'Вы уже на площадке':'1 игровой день · дорога '+money(choice.fare)+' · содержание '+money(status.upkeep))+'</small></span></div><p>'+ (status.current?'Выберите другую площадку.':status.reason?escape(status.reason):status.freeReturn?'Бесплатное возвращение; содержание оплатит город, слава снизится.':'Всего '+money(status.total)+' · подтверждение перед поездкой.')+'</p></div></section>'+
 '<aside class="campaign-panel campaign-company"><div class="campaign-company-title">'+icon('icon-company')+'<h2>Компания · '+s.roster.length+'</h2></div><div class="campaign-roster">'+roster+'</div><button class="campaign-button" data-extra="recruit">'+icon('icon-company')+'Нанять бойца</button><div class="campaign-upkeep">'+icon('icon-coins')+'<span>Содержание в день</span><strong>'+money(school.upkeep())+'</strong></div><button class="campaign-button" data-extra="history">'+icon('icon-contract')+'Журнал компании</button></aside></section>';
}
