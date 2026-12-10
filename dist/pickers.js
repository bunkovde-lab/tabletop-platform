// Keep the form control as the source of truth for saving and change handlers.
let sequence = 0;
const expanded = () => document.querySelector('.game-picker[open]');

function close(picker, returnFocus = false) {
  picker.open = false;
  if (returnFocus) picker.querySelector('summary').focus();
}

document.addEventListener('pointerdown', event => {
  const picker = expanded();
  if (picker && !picker.contains(event.target)) close(picker);
});
document.addEventListener('keydown', event => {
  const picker = expanded();
  if (picker && event.key === 'Escape') {
    event.preventDefault();
    close(picker, true);
  }
});

export function upgradePickers(root) {
  for (const select of root.querySelectorAll('select:not([multiple])')) {
    const picker = document.createElement('details');
    picker.className = 'game-picker';
    const summary = document.createElement('summary');
    const label = [...select.labels].map(node =>
      [...node.childNodes].filter(child => child.nodeType === Node.TEXT_NODE).map(child => child.textContent).join('')
    ).join(' ').trim();
    const group = document.createElement('div');
    group.className = 'game-options';
    group.id = 'game-options-' + ++sequence;
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label || 'Варианты');
    summary.setAttribute('aria-controls', group.id);
    picker.append(summary, group);

    const buttons = [...select.options].map((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'game-option';
      button.dataset.optionIndex = index;
      button.disabled = option.disabled || !!option.closest('optgroup[disabled]');
      button.textContent = option.label;
      if (option.dataset.help) {
        const help = document.createElement('small');
        help.textContent = option.dataset.help;
        button.append(help);
      }
      group.append(button);
      return button;
    });

    function sync() {
      const option = select.selectedOptions[0];
      summary.textContent = option?.label || 'Выбрать';
      summary.setAttribute('aria-label', label ? label + ', ' + summary.textContent : summary.textContent);
      for (const [index, button] of buttons.entries()) {
        button.setAttribute('aria-pressed', String(index === select.selectedIndex));
      }
    }
    sync();
    picker.addEventListener('click', event => {
      event.stopPropagation();
      if (event.target.closest('summary')) {
        event.preventDefault();
        const previous = expanded();
        if (previous && previous !== picker) close(previous);
        picker.open = !picker.open;
      }
      const button = event.target.closest('.game-option');
      if (!button) return;
      const index = Number(button.dataset.optionIndex);
      close(picker, true);
      if (index === select.selectedIndex) return;
      select.selectedIndex = index;
      select.dispatchEvent(new Event('change', {bubbles:true}));
      if (!summary.isConnected) {
        const replacement = [...root.querySelectorAll('select')].find(node =>
          select.id ? node.id === select.id : node.name === select.name);
        replacement?.nextElementSibling?.querySelector('summary')?.focus({preventScroll:true});
      }
    });
    picker.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const previous = expanded();
      if (previous && previous !== picker) close(previous);
      picker.open = true;
      const choices = buttons.filter(button => !button.disabled);
      const index = choices.indexOf(document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 :
        index < 0 ? Math.max(0, choices.indexOf(buttons[select.selectedIndex])) :
        Math.max(0, Math.min(choices.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
      choices[next]?.focus();
    });
    if (select.disabled) {
      summary.setAttribute('aria-disabled', 'true');
      picker.addEventListener('click', event => event.preventDefault(), {capture:true});
      picker.addEventListener('keydown', event => {
        if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, {capture:true});
    }
    select.addEventListener('change', sync);
    select.classList.add('native-picker');
    select.after(picker);
  }
}
