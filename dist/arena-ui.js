import {CONTRACTS,ROLES} from './school.js?v=arena-season';
import {battleSite} from './journey.js?v=arena-season';
import {SEASON_DAYS} from './league.js';
import {escapeText as e} from './company-ui.js?v=arena1';

const RISKS = ['Без риска травм', 'Обычный риск травмы', 'Высокий риск травм'];

export function opponentPortrait(opponent, portrait) {
  return `<span class="arena-enemy-portrait" aria-hidden="true">${portrait(opponent)}</span>`;
}

export function opponentSummary({opponent,profile,enemyFame,enemyPlan}) {
  return `<strong>${e(opponent.name)}</strong>
    <small>${e(ROLES[opponent.role])} · Ур. ${opponent.level}${enemyFame===undefined?'':' · Слава '+enemyFame}</small>
    <small>Здоровье ${profile.maxHp} · Сила ${opponent.stats.strength} · Техника ${opponent.stats.technique}</small>
    ${enemyPlan?`<small>${e(enemyPlan)}</small>`:''}`;
}

export function battleVenue(offer) {
  const site=battleSite(offer.siteId||offer.arenaId);
  return `<figure class="duel-venue">
    <img src="assets/${site.image}" alt="">
    <figcaption><strong>${e(offer.arenaName)}</strong><small>${e(offer.arenaCondition||site.condition)}</small></figcaption>
  </figure>`;
}

export function leagueLabel(school,offer) {
  if(!offer.rivalId)return 'Вне зачёта лиги';
  if(school.state.league.dailyBouts>=2)return 'Лимит зачёта сегодня исчерпан';
  return 'В зачёт лиги · '+offer.rivalSchool;
}

export function opponentGear(offer) {
  if(!offer.enemyGear?.length)return '';
  return `<details class="duel-gear"><summary>Оружие и защита</summary>
    <ul>${offer.enemyGear.map(item=>`<li>${e(item.name)} · ${e(item.quality.toLowerCase())}</li>`).join('')}</ul>
  </details>`;
}

export function arenaOverview(school) {
  const venue=school.currentArena();
  const season=school.state.league;
  const place=school.leagueTable().findIndex(row=>row.you)+1;
  return `<section class="arena-overview" aria-label="Площадка и лига">
    <img class="arena-overview-art" src="assets/${venue.image}" alt="">
    <div class="arena-overview-text">
      <h1>${e(venue.name)}</h1>
      <p>${e(venue.town)} · ${e(venue.condition)}</p>
      <small>${e(venue.rule)}</small>
    </div>
    <details class="arena-league-tools">
      <summary>Лига, кубок и другие арены</summary>
      <div class="arena-overview-actions">
        <button type="button" data-extra="league"><strong>Лига школ</strong>
          <small>Сезон ${season.season} · День ${school.leagueDay()} / ${SEASON_DAYS}</small>
          <small>${place}-е место · ${season.points} очк. · ${season.dailyBouts} / 2 боя в зачёт сегодня</small>
        </button>
        <button type="button" data-extra="cup">Кубок Пепла</button>
        <button type="button" data-extra="journey">Другие арены</button>
      </div>
    </details>
  </section>`;
}

export function arenaOffers(school, portrait) {
  return `<section class="arena-offers" aria-label="Афиша боёв">${CONTRACTS.filter(contract => contract.description).map(({id}) => {
    const offer = school.offer(id);
    const status = offer.used?'Сыграно сегодня':offer.locked?'Нужно славы '+offer.requiredFame:
      school.state.gold<offer.fee?'Недостаточно средств на взнос':'Доступно';
    const weapon=offer.enemyGear?.find(item=>item.slot==='weapon');
    const armor=offer.enemyGear?.find(item=>item.slot==='armor');
    return `<button type="button" class="arena-offer" data-contract="${id}">
      <span class="arena-offer-heading"><strong>${e(offer.name)}</strong><small>${e(status)}</small></span>
      <small>${e(offer.arenaName)} · ${e(offer.difficulty)} · ${e(leagueLabel(school,offer))}</small>
      <span class="arena-offer-opponent">
        <span class="arena-opponent-data">${opponentSummary(offer)}</span>
        ${opponentPortrait(offer.opponent,portrait)}
      </span>
      <small>${e([weapon?.name,armor?.name].filter(Boolean).join(' · '))}</small>
      <span class="arena-offer-purse">Гонорар ${offer.appearance} · Победа +${offer.prize} · Взнос ${offer.fee} ден.</span>
      <small>${RISKS[offer.danger]}</small>
    </button>`;
  }).join('')}</section>`;
}
