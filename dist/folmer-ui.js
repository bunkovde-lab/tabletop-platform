import {TARGETS,STYLES,PACES} from './folmer-combat.js?v=finals1';
import {MATCHUP_RULES,TACTIC_HINTS} from './combat-matchups.js';
export const art=(i,cls='')=>`<span aria-hidden="true" class="f-art ${cls}" style="--art-x:${i%4*100/3}%;--art-y:${Math.floor(i/4)*100/3}%"></span>`;
export function installBattleUI(getDuel,checkpoint=()=>{}){
 const dock=document.createElement('section');dock.id='folmer-dock';dock.setAttribute('aria-label','Тактика автобоя');
 const group=(key,label,values)=>`<fieldset><legend>${label}</legend><div class="f-choices ${key}">${Object.entries(values).map(([v,c])=>`<button data-tactic="${key}" data-value="${v}" aria-pressed="false">${art(c.icon)}<span>${c.name}</span></button>`).join('')}</div></fieldset>`;
 dock.innerHTML=group('style','Стиль боя',STYLES)+`<button type="button" id="f-toggle" aria-controls="f-advanced" aria-expanded="false">Тактика и способности</button><div id="f-advanced">${group('target','Цель ударов',TARGETS)}${group('pace','Темп',PACES)}<div class="f-powers">${[['blood','Кровь',10],['magic','Магия',11],['mutation','Мутация',12]].map(([k,n,i])=>`<button data-power="${k}" aria-label="${n}: информация">${art(i)}<span>${n}</span><small id="power-${k}"></small></button>`).join('')}</div><div class="f-resource" id="f-resource"></div></div><p id="f-feedback" role="status" aria-live="polite"></p>`;
 document.getElementById('app').append(dock);
 dock.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
 if(b.id==='f-toggle'){
  const expanded=b.getAttribute('aria-expanded')==='true';
  b.setAttribute('aria-expanded',String(!expanded));
  b.textContent=expanded?'Тактика и способности':'Свернуть тактику';
  return;
 }
 const d=getDuel();if(b.dataset.tactic){if(d.setTactic(b.dataset.tactic,b.dataset.value)){
  for(const option of b.closest('.f-choices').querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===b));
  checkpoint();document.getElementById('f-feedback').textContent=d.folmer.version>=MATCHUP_RULES?TACTIC_HINTS[b.dataset.tactic][b.dataset.value]:'Приоритет изменён. Применяется к следующему действию.';}}else{const k=b.dataset.power,info={blood:'Кровь накапливается от успешных попаданий. При здоровье ниже 75% автоматически расходует 25 крови и восстанавливает 8% здоровья. Задержка 9 секунд.',magic:'Рунный заслон: при здоровье ниже 85% расходует 20 маны и повышает шанс защиты на 3 секунды. Задержка 10 секунд.',mutation:'Сменный орган выбирается в убежище. В ближнем бою автоматически проводит дополнительную атаку за 18 сил, не чаще раза в 9 секунд.'};document.getElementById('f-feedback').textContent=info[k];}});
 return {sync(){const d=getDuel(),f=d.fighters[0];dock.hidden=!['ready','fighting'].includes(d.phase);for(const b of dock.querySelectorAll('[data-tactic]'))b.setAttribute('aria-pressed',String(d.folmer[b.dataset.tactic]===b.dataset.value));for(const k of ['blood','magic','mutation']){const on=k==='mutation'?f.config.mutation!=='none':f.config[k];const b=dock.querySelector(`[data-power="${k}"]`);b.classList.toggle('locked',!on);document.getElementById('power-'+k).textContent=!on?'Не выбрано':f.skillCooldown[k]>0?Math.ceil(f.skillCooldown[k])+' с':'Авто';}document.getElementById('f-resource').textContent=`Кровь ${Math.floor(f.blood)}/100 · Мана ${Math.floor(f.mana)}/60 · Силы ${Math.floor(f.stamina)}/100`;}};
}
