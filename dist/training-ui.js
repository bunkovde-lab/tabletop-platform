import {STAT_HELP} from './fighter-ui.js';
import {STAT_NAMES} from './school.js?v=expedition1';
export function trainingView(school,f,stat='strength'){
 const status=school.trainingStatus(f.id,stat);
 return `<div class="training-form"><label for="training-stat">Показатель</label><select id="training-stat">${Object.entries(STAT_NAMES).map(([key,name])=>`<option data-help="${STAT_HELP[key]}" value="${key}"${key===stat?' selected':''}>${name}</option>`).join('')}</select><button class="secondary-action" data-action="train" data-id="${f.id}" aria-describedby="training-reason"${status.allowed?'':' disabled'}>Учить · ${status.cost} ден.</button></div><p id="training-reason" class="training-reason" role="status">${status.reason||'Обучение доступно. Завершится завтра.'}</p><p>Максимум показателя: 30.</p>`;
}
