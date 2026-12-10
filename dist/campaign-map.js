import {ARENAS} from './journey.js';

const ASSET='assets/campaign-ui/';
import {MAP_WIDTH,MAP_HEIGHT,WORLD_POINTS,ROAD_SEGMENTS,roadRoute,pointPercent,polyline} from './world-map-data.js';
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
 const path=roadRoute(current,chosen);
 return '<svg class="campaign-routes" viewBox="0 0 '+MAP_WIDTH+' '+MAP_HEIGHT+'" aria-hidden="true">'+
 Object.values(ROAD_SEGMENTS).map(points=>'<polyline class="road-base" points="'+polyline(points)+'"/>').join('')+
 (path.length?'<polyline class="route-active" points="'+polyline(path)+'"/>':'')+'</svg>';
}

export function campaignMapView({school,chosen,selected,canvas,zoom=1}){
 const s=school.state,current=s.circuit.location,point=WORLD_POINTS[chosen]||WORLD_POINTS[current];
 const choice=point.arena?ARENAS.find(a=>a.id===point.arena):null;
 const status=choice?routeStatus(school,choice.id):{current:false,allowed:false,reason:'Поселение ещё не открыто для посещения.'};
 const where=WORLD_POINTS[current];
 const mapZoom=Math.max(1,Math.min(2,Number(zoom)||1));
 const marker=p=>{
  const [x,y]=pointPercent(p.point),here=current===p.id,active=point.id===p.id,a=ARENAS.find(a=>a.id===p.arena),locked=a&&s.fame<a.fame;
  return '<button type="button" class="campaign-map-marker'+(here?' here':'')+(locked?' locked-venue':'')+(!a?' preview-point':'')+'" data-map-select="'+p.id+'" style="left:'+x+'%;top:'+y+'%" aria-pressed="'+active+'" title="'+escape(p.kind)+'"><span class="campaign-marker-label"><img src="'+ASSET+p.icon+'.webp" alt=""><span>'+escape(p.name)+'</span></span><i class="campaign-marker-stem" aria-hidden="true"></i><i class="campaign-marker-pin" aria-hidden="true"></i><span class="campaign-marker-state">'+(here?'Вы здесь':!a?'Осмотр':locked?'Слава '+a.fame:'')+'</span></button>';
 };
 const roster=s.roster.map(f=>{
  const max=school.maxHp(f),hp=Math.ceil(f.hp),pct=Math.min(100,Math.max(0,100*f.hp/Math.max(1,max)));
  return '<button type="button" class="campaign-roster-card" data-select="'+escape(f.id)+'" aria-pressed="'+(selected===f.id)+'"><div class="campaign-portrait">'+canvas(f)+'</div><div class="campaign-roster-data"><strong>'+escape(f.name)+'</strong><small>Ур. '+escape(f.level)+'</small><div class="campaign-health" role="progressbar" aria-label="Здоровье" aria-valuenow="'+hp+'" aria-valuemax="'+max+'" aria-valuemin="0"><i style="width:'+pct+'%"></i></div><small>'+hp+' / '+max+' · '+escape(school.status(f))+'</small></div></button>';
 }).join('');
 const primary=status.current?'<button class="campaign-button primary" data-do="settlement">'+icon('icon-company')+'Войти в поселение</button><button class="campaign-button" data-do="arena">'+icon('icon-arena')+'Контракты арены</button>':choice?'<button class="campaign-button primary" data-map-travel="'+choice.id+'"'+(status.allowed?'':' disabled')+'>'+icon('icon-map')+'Отправиться</button>':'<p class="campaign-locked-note">Осмотр местности · посещение пока недоступно</p>';
 const local=status.current?'<button class="campaign-button" data-do="clinic">'+icon('icon-health')+'Лечебница</button><button class="campaign-button" data-do="gear">'+icon('icon-character')+'Снаряжение</button><button class="campaign-button" data-do="train">'+icon('icon-knowledge')+'Тренировка</button><button class="campaign-button" data-extra="council">'+icon('icon-contract')+'Дела убежища</button>':'';
 const art=point.art?'<img class="campaign-location-art" src="'+ASSET+point.art+'" alt="Вид поселения">':choice?'<img class="campaign-location-art" src="assets/'+escape(choice.image)+'" alt="Вид арены">':'<div class="campaign-location-art campaign-map-crop" role="img" aria-label="Вид местности" style="background-position:'+point.artPosition+'"></div>';
 const title=where.name+(point.id===current?'':' → '+point.name);
 const summary=choice?(status.current?'Вы уже на площадке':'1 игровой день · дорога '+money(choice.fare)+' · содержание '+money(status.upkeep)):'Местность отмечена на карте';
 const note=status.current?'Выберите точку назначения.':status.reason?escape(status.reason):status.freeReturn?'Бесплатное возвращение; содержание оплатит город, слава снизится.':'Всего '+money(status.total)+' · подтверждение перед поездкой.';
 return '<section class="campaign-map" aria-label="Глобальная карта">'+
 '<aside class="campaign-panel campaign-location"><div class="campaign-panel-kicker">'+escape(point.kind)+'</div><h1>'+escape(point.name)+'</h1>'+art+'<p>'+escape(choice?choice.brief:point.brief)+'</p>'+(choice?'<p class="campaign-rule"><strong>'+escape(choice.name)+' · '+escape(choice.condition)+'</strong><br>'+escape(choice.rule)+'</p>':'')+'<div class="campaign-location-actions">'+primary+local+'</div></aside>'+
 '<section class="campaign-center campaign-panel"><div class="campaign-map-heading"><div><h2>Вольный Рель</h2><small>Пилотный регион · доступные арены и будущие поселения</small></div><div class="campaign-zoom"><button data-map-zoom="-1" aria-label="Уменьшить карту"'+(mapZoom===1?' disabled':'')+'>−</button><span>'+Math.round(mapZoom*100)+'%</span><button data-map-zoom="1" aria-label="Увеличить карту"'+(mapZoom===2?' disabled':'')+'>+</button></div></div>'+
 '<label class="phone-map-location">Точка на карте <select id="map-point">'+Object.values(WORLD_POINTS).map(entry=>'<option value="'+entry.id+'"'+(entry.id===point.id?' selected':'')+'>'+escape(entry.name)+'</option>').join('')+'</select></label>'+
 '<div class="campaign-map-viewport" tabindex="0" aria-label="Карта региона, прокрутка для перемещения"><div class="campaign-map-stage" style="--map-zoom:'+mapZoom+'">'+
 '<img class="campaign-world-art" src="'+ASSET+'world-map.webp" width="'+MAP_WIDTH+'" height="'+MAP_HEIGHT+'" alt="" draggable="false"><img class="campaign-map-compass" src="'+ASSET+'compass.webp" alt="">'+lines(current,point.id)+Object.values(WORLD_POINTS).map(marker).join('')+'</div></div>'+
 '<div class="campaign-route-bar" aria-live="polite"><div>'+icon('icon-map')+'<span><strong>'+escape(title)+'</strong><small>'+summary+'</small></span></div><p>'+note+'</p>'+(choice&&!status.current&&status.allowed?'<button class="campaign-button primary campaign-travel" data-map-travel="'+choice.id+'">Отправиться</button>':status.current?'<button class="campaign-button primary phone-enter-town" data-do="settlement">Войти в поселение</button>':'')+'</div></section>'+
 '<aside class="campaign-panel campaign-company"><div class="campaign-company-title">'+icon('icon-company')+'<h2>Компания · '+s.roster.length+'</h2></div><div class="campaign-roster">'+roster+'</div><button class="campaign-button" data-extra="recruit">'+icon('icon-company')+'Нанять бойца</button><div class="campaign-upkeep">'+icon('icon-coins')+'<span>Содержание в день</span><strong>'+money(school.upkeep())+'</strong></div><button class="campaign-button" data-do="journal">'+icon('icon-contract')+'Журнал компании</button></aside></section>';
}
