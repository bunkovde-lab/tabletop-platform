import {CONTRACTS,ROLES} from './school.js?v=expedition1';
import {escapeText as e} from './company-ui.js?v=arena1';

const RISKS = ['Без риска травм', 'Обычный риск травмы', 'Высокий риск травмы'];

export function opponentPortrait(opponent, portrait) {
  return `<span class="arena-enemy-portrait" aria-hidden="true">${portrait(opponent)}</span>`;
}

export function opponentSummary({opponent,profile}) {
  return `<strong>${e(opponent.name)}</strong>
    <small>${e(ROLES[opponent.role])} · Ур. ${opponent.level}</small>
    <small>Здоровье ${profile.maxHp} · Сила ${opponent.stats.strength} · Техника ${opponent.stats.technique}</small>`;
}

export function arenaOffers(school, portrait) {
  return `<section class="arena-offers" aria-label="Афиша боёв">${CONTRACTS.filter(contract => contract.description).map(({id}) => {
    const offer = school.offer(id);
    const status = offer.used?'Сыграно сегодня':offer.locked?'Нужно славы '+offer.requiredFame:
      school.state.gold<offer.fee?'Недостаточно средств на взнос':'Доступно';
    return `<button type="button" class="arena-offer" data-contract="${id}">
      <span class="arena-offer-heading"><strong>${e(offer.name)}</strong><small>${e(status)}</small></span>
      <span class="arena-offer-opponent">
        <span class="arena-opponent-data">${opponentSummary(offer)}</span>
        ${opponentPortrait(offer.opponent,portrait)}
      </span>
      <span class="arena-offer-purse">Гонорар ${offer.appearance} · Победа +${offer.prize} · Взнос ${offer.fee} ден.</span>
      <small>${RISKS[offer.danger]}</small>
    </button>`;
  }).join('')}</section>`;
}
