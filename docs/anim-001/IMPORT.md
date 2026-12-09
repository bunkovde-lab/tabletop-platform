# Автоматический импорт ANIM-001

## В репозитории

Установить Python 3 и Pillow: `python3 -m pip install Pillow`. Runtime игры дополнительных зависимостей не требует.

```sh
python3 tools/asset-pipeline/import-pack.py --input dist/assets/packs/reference/manifest.json --root dist/assets --output dist/assets/packs/reference --register
npm test
```

`--root` задаёт разрешённый корень исходников. Без него разрешены только файлы рядом с manifest и в его подкаталогах. Все ссылки из manifest относительны самому manifest. Импортёр проверяет RGBA/альфу, имена, обязательную анатомию, совместимость слотов/мутаций, размеры, крепления и бюджет изображений. Создаёт atlas.png, manifest.runtime.json, diagnostics.json. `--register` добавляет пакет в dist/assets/packs/catalog.json. Для включения пакета по умолчанию изменить catalog.defaultPack либо передать profile.assetPack. Логика контроллера не меняется.

Сборка самодостаточного примера из дизайнерского архива:

```sh
python3 tools/asset-pipeline/import-pack.py --input example/assets/packs/reference/manifest.json --root example/assets --output imported-reference
```

В архиве оставлен dist/assets/rigs/humanoid_v1.json для проверки совместимости импортёром. Ключ --register в автономном архиве не нужен.

## Нарезка листа

Раздельная анатомия ANIM-001.2 использует лист 4×4 по 512 px и опциональный `anatomyLayout: "split"`. См. [лист и крепления для дальних сегментов](ANIM-001.2.md). Формат с девятью частями и пример 3×3 ниже остаются рабочими.

В manifest добавить `sheet:{"image":"body.png","columns":3,"rows":3}`. В ресурсах вместо image задать `cell:[column,row]`, индексы с нуля. Для произвольных областей использовать `rect:[x,y,width,height]`. sourceSize, pivot, proximal и distal относятся к выделенной необрезанной ячейке. Нельзя включать подписи/линии документационного шаблона в итоговый лист. При ошибке команда возвращает ненулевой exit code и JSON с причиной; успешный отчёт сохраняется рядом с атласом.

## В браузере

Открыть rig-lab.html. Выбрать manifest.json и все PNG пакета одним набором файлов. Имена PNG должны быть уникальны: браузер сопоставляет их по basename. Для нового пакета использовать новый id. Альтернативно загрузить по URL уже упакованный manifest.runtime.json с того же сайта. Выбрать анимацию, оружейный профиль, сторону и 1/2/4 бойцов. Проверить суставы, мутацию, травму и все независимые слоты. Пауза/¼ скорости/шаг кадра позволяют оценить крепления. Поле «Фаза движения, %» и кнопка «Контакт · 48%» фиксируют точную позу. Атакующие движения фильтруются по оружейному профилю.

Pivot и offset правятся в Lab без пересоздания скелета. Экспортировать JSON и atlas.png. При повторном импорте выбрать оба файла; source PNG нужны только для повторной упаковки из исходников. Для изменения опорных точек проксимального/дистального суставов программист правит manifest и повторно запускает CLI: GUI редактирует pivot/offset, а не форму всей кости.

## Проверка нового пакета

1. Все 16 движений на ¼ и 1×; финальная поза поражения.
2. Оба направления, обе стороны конечностей; анатомические ID неизменны.
3. Все используемые weapon_profiles.motions, ошибка двуручного хвата <1 px в достижимых позах.
4. Опорная стопа не движется относительно земли; нет пустых просветов в шее/поясе/суставах.
5. Снять/надеть/разрушить каждый предмет во время движения; остальные сегменты и ход анимации сохраняются.
6. Замена только кисти/предплечья и мутация длины; корректная обратная замена.
7. Перезапуск игры с прежним сохранением и сохранённым незавершённым боем.
8. 2/4 бойца: записать FPS, controller ms/frame, тип устройства, браузер, разрешение, число объектов. Цель 60, минимум 30 на выбранных реальных планшетах. Браузерный тест на сервере не заменяет Android-тест.

## Исходники

- dist/animation/math.js — IK и мировые трансформации.
- dist/animation/controller.js — движения, переходы, травмы, хват, инерция.
- dist/animation/library.js — загрузка и валидация.
- dist/folmer-rig.js — Phaser hierarchy, anatomy/equipment adapter.
- dist/animation/effect-pool.js — ограниченные пулы боевых эффектов.
- dist/animation/canvas-preview.js — сборка превью инвентаря тем же rig.
- dist/rig-lab.js — интеграционная лаборатория.
- tools/asset-pipeline/import-pack.py — CLI.
- tests/animation.test.mjs и tests/asset-pipeline.test.py — проверки ANIM-001.

Опубликованная игра: https://lanista-painted-arena.jazzywren11.chatgpt.site/
Лаборатория: https://lanista-painted-arena.jazzywren11.chatgpt.site/rig-lab.html
Комплект: https://lanista-painted-arena.jazzywren11.chatgpt.site/anim-001-designer-kit.zip
