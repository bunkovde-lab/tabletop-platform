export const ECONOMY_LABELS = {
  wages: 'Жалование',
  camp: 'Содержание лагеря',
  travel: 'Дорога',
  training: 'Обучение',
  treatment: 'Лечение',
  repairs: 'Ремонт',
  development: 'Развитие',
  hiring: 'Найм',
  equipment: 'Снаряжение',
  arena: 'Арена и награды',
  patrons: 'Покровители',
  events: 'События',
  other: 'Прочее',
};

export function validateLedger(state) {
  state.ledger ??= [];
  if (!Array.isArray(state.ledger) || state.ledger.length > 60 ||
      !state.ledger.every(entry => entry && Number.isInteger(entry.day) &&
        entry.day >= 1 && entry.day <= state.day &&
        Object.hasOwn(ECONOMY_LABELS, entry.category) &&
        Number.isFinite(entry.amount) && entry.amount !== 0 &&
        Number.isFinite(entry.balance) && entry.balance >= 0)) {
    throw new Error('Неверный журнал казны.');
  }
}

export const CompanyMethods = {
  dailyExpenses() {
    return {wages: this.state.roster.length * 6, camp: 7};
  },

  credit(amount, category = 'other') {
    if (!amount) return;
    this.state.gold += amount;
    this.state.ledger.unshift({day: this.state.day, category, amount, balance: this.state.gold});
    this.state.ledger.length = Math.min(60, this.state.ledger.length);
  },

  dismiss(id) {
    this.assertIdle();
    const fighter = this.fighter(id);
    if (fighter === this.state.roster[0]) throw new Error('Командир остаётся в компании.');
    if (fighter.task) throw new Error('Сначала дождись завершения задания бойца.');
    this.state.roster = this.state.roster.filter(member => member !== fighter);
    this.log(`${fighter.name} покидает компанию. Снаряжение остаётся в кладовой.`);
  },
};
