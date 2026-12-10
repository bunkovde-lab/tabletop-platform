# Текущее состояние «Фольмер — Арена»

Срез [TECH-RECOVERY-001](docs/recovery/TECH-RECOVERY-001.md), 10 декабря 2026 года. Актуальный снимок для продолжения работы всегда задаёт `origin/main` ([ветка](https://github.com/bunkovde-lab/tabletop-platform/tree/main)).

| Система | Что доступно | Где продолжать |
| --- | --- | --- |
| Убежище | Состав, подготовка, лечение, инвентарь, торговец, навыки и обучение | `dist/sample.js`, `dist/school.js` |
| Кампания | Художественная карта, шесть точек, трассированные дороги, региональные площадки, проверка доступности и стоимости поездок, поселения и заведения | [UI-004](docs/folmer/UI-004.md), [UI-005](docs/folmer/UI-005.md), `dist/campaign-map.js`, `dist/journey.js` |
| Арена | Бой на Phaser, тактические приказы, анатомические зоны, износ, мутации и восстановление боя из контрольной точки | `dist/game.js`, `dist/folmer-combat.js`, `dist/school.js` |
| Модульные бойцы | Два стартовых тела в базовой одежде, классический боец, шесть лиц, два комплекта с независимыми слотами в лаборатории, оружие и щит | [ARENA_BASELINES.md](docs/anim-001/ARENA_BASELINES.md), [ART_STANDARD.md](ART_STANDARD.md) |
| Публикация | GitHub Actions проверяет исходники и собирает GitHub Pages из `dist/` | [Играть](https://bunkovde-lab.github.io/tabletop-platform/), [лаборатория](https://bunkovde-lab.github.io/tabletop-platform/rig-lab.html), [Actions](https://github.com/bunkovde-lab/tabletop-platform/actions) |

Внешний вид экипировки в основной игре берётся из предметов игровой модели. Полный смешиваемый гардероб обоих комплектов предназначен для лаборатории. Лицо выбирается в оружейной игры и сохраняется у бойца.

Запуск, сборка и проверки описаны в [TESTING.md](TESTING.md). Актуальные дефекты перечислены в [KNOWN_BUGS.md](KNOWN_BUGS.md). Массовая генерация модульной брони ожидает художественной приёмки по [решению](DECISIONS.md).
