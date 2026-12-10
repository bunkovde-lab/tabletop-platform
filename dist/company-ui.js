import {fighterHealth,fighterVitals} from './fighter-ui.js?v=arena1';
import {armoryIcon} from './armory-icons.js';
import {BACKGROUNDS} from './recruits.js?v=expedition1';
import {ARENAS} from './journey.js?v=expedition1';
import {ROLES, STAT_NAMES} from './school.js?v=expedition1';
import {ECONOMY_LABELS} from './company.js?v=expedition1';

export const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));

export function menuView({hasSave, hasBackup}) {
  return `<section class="alpha-title">
    <div class="alpha-title-panel">
      <h1>Фольмер <span>Арена</span></h1>
      <div class="alpha-menu-actions">
        ${hasSave ? '<button class="alpha-primary" data-do="continue">Продолжить кампанию</button>' : ''}
        <button ${hasSave ? '' : 'class="alpha-primary"'} data-do="new-company">Новая игра</button>
        ${hasSave ? '<button data-extra="backup">Скачать сохранение</button>' : ''}
        <button data-do="import">Загрузить сохранение</button><input hidden type="file" id="campaign-import" aria-label="Загрузить сохранение" accept=".json,application/json">
        ${hasBackup ? '<button data-do="restore-previous">Восстановить предыдущую кампанию</button>' : ''}
        <button data-do="settings">Настройки</button>
      </div>
    </div>
  </section>`;
}

export function creatorView({draft, preview, portrait, faces}) {
  const e = escapeText;
  function options(entries, selected) {
    return entries.map(([id, label]) =>
      `<option value="${e(id)}"${id === selected ? ' selected' : ''}>${e(label)}</option>`).join('');
  }
  const origin = BACKGROUNDS.find(bg => bg.id === draft.origin);
  return `<section class="alpha-creator alpha-page">
    <div class="alpha-character-preview">${portrait(preview)}</div>
    <form id="company-creator" class="alpha-panel">
      <h1>Командир компании</h1>
      <label>Имя<input name="name" required maxlength="40" value="${e(draft.name)}" autocomplete="off"></label>
      <label>Подготовка<select name="role">${options(Object.entries(ROLES), draft.role)}</select></label>
      <label>Происхождение<select name="origin">${options(BACKGROUNDS.map(bg => [bg.id, bg.name]), draft.origin)}</select></label>
      <p class="alpha-muted">${e(origin.story)}</p>
      <label>Лицо<select name="headVariant">${options(faces, draft.headVariant)}</select></label>
      <dl class="alpha-stats">${Object.entries(STAT_NAMES).map(([id, label]) =>
        `<div><dt>${label}</dt><dd>${preview.stats[id]}</dd></div>`).join('')}</dl>
      <div class="alpha-actions">
        <button type="submit" class="alpha-primary">Основать компанию</button>
        <button type="button" data-do="main-menu">Назад</button>
      </div>
    </form>
  </section>`;
}

export function rosterPicker({school, selected, portrait, showCondition=false, openHero=false}) {
  return `<div class="roster-picker${showCondition?' arena-roster':''}" role="group" aria-label="Выбрать бойца">${school.state.roster.map((member,index) => {
    const commander = index === 0;
    const role = ROLES[member.role];
    const status = school.status(member);
    const {hp,maxHp} = fighterHealth(school,member);
    const condition = showCondition?`<span class="arena-roster-data">
      <small>${escapeText(role)} · Ур. ${member.level}</small>
      <small>Сила ${member.stats.strength} · Техника ${member.stats.technique}</small>
      <small>Здоровье ${hp}/${maxHp}</small>
      <progress value="${hp}" max="${maxHp}" aria-label="Здоровье"></progress>
      <small class="arena-roster-status" data-ready="${school.available(member)}">${escapeText(status)}</small>
    </span>`:'';
    return `<button type="button" class="roster-choice" data-select="${escapeText(member.id)}"${openHero?' data-open-hero':''}
      aria-pressed="${member.id===selected}" aria-label="${escapeText([openHero?'Открыть героя':null,member.name,commander?'Командир':null,role,status,showCondition?'Здоровье '+hp+'/'+maxHp:null].filter(Boolean).join(' · '))}">
      <span class="roster-face ${member.role}" aria-hidden="true">${portrait(member)}
        <img class="roster-emblem" src="assets/ui/${commander?'fame':member.role==='murmillo'?'guard':'attack'}.svg" alt="">
      </span>
      <strong>${escapeText(member.name)}</strong>
      ${condition}
    </button>`;
  }).join('')}</div>`;
}

export function companyView({school, selected, portrait}) {
  const e = escapeText;
  const {wages, camp} = school.dailyExpenses();
  const members = school.state.roster;
  const member = members.find(f => f.id === selected) || members[0];
  const commander = member.id === members[0].id;
  const gear = Object.keys(member.equipment).map(slot => school.gear(member,slot)).filter(Boolean);
  return `<section class="alpha-page company-page">
    <div class="alpha-heading">
      <div><h1>Вольная компания</h1><p>Состав ${members.length}/6 · Жалование ${wages} ден. · Лагерь ${camp} ден. в день</p></div>
      <button data-extra="recruit" class="alpha-primary">Нанять бойца</button>
    </div>
    <p class="alpha-muted">Выберите портрет бойца, чтобы открыть его характеристики, снаряжение и навыки.</p>
    ${rosterPicker({school,selected,portrait,openHero:true})}
    <article class="alpha-panel company-member">
      <h2>${e(member.name)}</h2>
      <p>${commander?'Командир · ':''}${ROLES[member.role]} · Ур. ${member.level}</p>
      <p>${e(school.status(member))} · Усталость ${member.fatigue}%</p>
      <div class="alpha-actions">
        <button data-do="clinic">Лечение</button>
        <button data-do="train">Обучение</button>${commander?'':'<button data-do="dismiss"'+(member.task?' disabled':'')+'>Отпустить</button>'}
      </div>
      ${fighterVitals(school,member)}
      ${gear.length?`<div class="armory-line" aria-label="Надетое снаряжение">${gear.map(item=>
        `<span title="${e(item.name)}" role="img" aria-label="${e(item.name)}">${armoryIcon(item)}</span>`).join('')}</div>`:''}
    </article>
  </section>`;
}

export function campView({school, fighter}) {
  const e = escapeText;
  const buildings = [
    ['yard', 'Тренировочный двор', 'train', 'train', 'Обучение'],
    ['clinic', 'Лазарет', 'clinic', 'clinic', 'Лечение'],
    ['workshop', 'Мастерская', 'gear', 'workshop', 'Ремонт'],
  ];
  return `<section class="alpha-page">
    <div class="alpha-camp-banner"><h1>Лагерь компании</h1><p>${e(fighter.name)} · ${e(school.status(fighter))}</p></div>
    <div class="alpha-roster">${buildings.map(([id, label, icon, action, verb]) => `<article class="alpha-panel">
      <h2><img class="icon" src="assets/ui/${icon}.svg" alt=""> ${label}</h2>
      <p>Уровень ${school.state.buildings[id]} из 3</p>
      <button ${action === 'workshop' ? 'data-extra' : 'data-do'}="${action}">${verb}</button>
    </article>`).join('')}</div>
    <div class="alpha-actions">
      <button data-extra="council">Дела компании</button><button data-extra="event">${school.state.event ? 'Открыть событие' : 'События'}</button>
      <button data-do="folmer-build">Магия и мутации</button>
    </div>
  </section>`;
}

export function journalView(school) {
  const e = escapeText;
  const {state} = school;
  const medals = ARENAS.filter(arena => state.circuit.records[arena.id].medal).length;
  const complete = state.cupsWon > 0 && medals === ARENAS.length && state.league.titles > 0;
  const ledger = state.ledger.map(entry => `<tr><td>${entry.day}</td><td>${ECONOMY_LABELS[entry.category]}</td>
    <td class="${entry.amount > 0 ? 'alpha-credit' : 'alpha-debit'}">${entry.amount > 0 ? '+' : ''}${entry.amount}</td><td>${entry.balance}</td></tr>`).join('');
  return `<section class="alpha-page"><h1>Журнал компании</h1>
    <div class="alpha-journal">
      <div>
        <article class="alpha-panel"><h2>${complete ? 'Арены Фольмера покорены' : 'Путь по аренам'}</h2>
          <ul><li>Кубок Пепла · ${state.cupsWon ? 'завоёван' : 'три победы подряд'}</li>
          <li>Знаки арен · ${medals}/${ARENAS.length}<ul>${ARENAS.map(arena => `<li>${e(arena.name)} · ${Math.min(3,state.circuit.records[arena.id].wins)}/3 победы</li>`).join('')}</ul></li>
          <li>Титул лиги школ · ${state.league.titles ? 'завоёван' : 'первое место по итогам сезона'}</li></ul>
          <button data-do="arena">К афише</button>
        </article>
        <article class="alpha-panel"><h2>Хроника</h2><ol class="alpha-history">${state.history.map(entry => `<li><small>День ${entry.day}</small> ${e(entry.text)}</li>`).join('')}</ol></article>
      </div>
      <article class="alpha-panel"><h2>Казна · ${state.gold} ден.</h2>
        ${ledger ? `<table><thead><tr><th>День</th><th>Операция</th><th>Ден.</th><th>Остаток</th></tr></thead><tbody>${ledger}</tbody></table>`
          : '<p>Движение монет появится после первого расхода или выплаты.</p>'}
      </article>
    </div></section>`;
}
