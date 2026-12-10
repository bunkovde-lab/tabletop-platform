// Matchups depend on the equipment and current orders on both sides.
export const MATCHUP_RULES = 2;
export const COMBAT_RULES = 3;

export const TACTIC_HINTS = {
  target: {
    head:'Без шлема голова уязвима. Риск оглушить выше по сопернику в натиске.',
    body:'Попадания в корпус отнимают выносливость.',
    arms:'Удары по рукам ослабляют блок. Цель особенно полезна против защитной стойки.',
    legs:'Попадания замедляют движение и атаки. Быстрому противнику сложнее уйти от удара по ногам.',
  },
  style: {
    attack:'Клинок опаснее для копейщика при сближении. Натиск уязвим против выжидающего копья.',
    balance:'Умеренный расход сил и защита. Можно нацелиться на слабую зону.',
    guard:'Блок лучше останавливает высокий темп. Копьё особенно опасно на дистанции против натиска.',
  },
  pace: {
    slow:'Размеренный темп бережёт силы и даёт больше времени на восстановление.',
    normal:'Обычный темп позволяет поддерживать давление без расхода сил быстрого темпа.',
    fast:'Высокий темп помогает навязать обмен, но быстрее расходует силы и хуже работает против защиты.',
  },
};

export function weaponFamily(fighter) {
  if (!fighter.heavy) return 'spear';
  return fighter.profile.visualEquipment?.weapon?.style==='mace'?'mace':'sword';
}

export function matchupStrike(fighter, enemy, zone, own, opposing, distance, technique) {
  const weapon=weaponFamily(fighter);
  const opposingWeapon=weaponFamily(enemy);
  const intactShield=enemy.heavy&&enemy.shieldIntegrity>0;
  const guarding=opposing?.style==='guard';
  const rushing=opposing?.style==='attack';
  let accuracy=0, damage=1, block=0, blockedCost=0, recoil=0, armorPiercing=0;

  if (zone==='head') {
    accuracy+=enemy.profile.helmet?-.035:rushing?.09:.055;
    if (!enemy.profile.helmet) damage*=1.08;
  }
  if (zone==='arms'&&guarding) {
    accuracy+=.08;
    damage*=1.18;
    block-=.085;
  }
  if (zone==='legs'&&opposing?.pace==='fast') {
    accuracy+=.08;
    damage*=1.1;
  }
  if (guarding&&own?.pace==='fast') {
    block+=.065;
    recoil=3;
  }

  if (weapon==='mace'&&technique!=='shield_bash') {
    if (intactShield) {
      block-=.085;
      blockedCost=4;
    }
    if (zone==='body'||zone==='arms') armorPiercing=.5;
  }
  if (weapon==='spear'&&own?.style==='guard') {
    if (opposingWeapon==='mace') {
      // A slow short weapon exposes its wielder to a resting point even after closing.
      accuracy+=distance>=205?.12:.08;
      damage*=distance>=205?1.38:1.24;
    } else if (distance>=205&&rushing) {
      accuracy+=.10;
      damage*=1.23;
    }
  }
  if (weapon==='sword'&&opposingWeapon==='spear'&&distance<=240&&own?.style==='attack'&&!technique) {
    accuracy+=.07;
    damage*=1.21;
  }
  return {accuracy,damage,block,blockedCost,recoil,armorPiercing};
}
