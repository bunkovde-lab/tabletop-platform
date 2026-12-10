# Запуск и тестирование

Из корня репозитория, Node.js 24 и Python 3.12:

```sh
python3 -m pip install -r requirements-dev.txt
npm test
python3 tools/asset-pipeline/build-designer-kit.py
python3 tools/asset-pipeline/build-designer-kit-v1.1.py
python3 -m http.server 8000 --directory dist
```

Сборка статическая. Пакеты художника пересобираются обеими Python-командами. [CI](.github/workflows/ci.yml) дополнительно проверяет импорт трёх тел и гардероба, пробы суставов и импорт пакета из ZIP. При проверке на чистом клоне генератор может обновить копии документации в `dist/anim-001/`. Такие рабочие файлы не смешивают с исходными изменениями.

```sh
for pack in classic-refit folmer-starter-male-v1 folmer-starter-female-v1 arena-wardrobe; do
  python3 tools/asset-pipeline/import-pack.py --input "dist/assets/packs/$pack/manifest.json" --root dist/assets --output "build/verify-$pack"
done
for pack in classic-refit folmer-starter-male-v1 folmer-starter-female-v1; do
  python3 tools/asset-pipeline/check-joints.py --manifest "dist/assets/packs/$pack/manifest.json"
done
```

## Браузерная приёмка

Установить Playwright и Chromium во временное окружение или использовать имеющиеся. Для собственного двоичного файла Chromium передать `CHROMIUM_PATH`. Запуск из корня, скрипт сам поднимает локальный сервер. Переменная `FOLMER_URL` подключает опубликованную сборку.

```sh
folmer_qa_tools=$(mktemp -d)
npm install --prefix "$folmer_qa_tools" playwright
"$folmer_qa_tools/node_modules/.bin/playwright" install chromium
NODE_PATH="$folmer_qa_tools/node_modules" node tests/browser/recovery.cjs build/recovery-browser
```

Матрица включает 1440×900, 1024×768 и 768×1024. Для планшетных размеров включена эмуляция касаний. Проверить экраны убежища, карты, поселения, оружейной и боя. Для сквозного сценария открыть из поселения торговца, вернуться в поселение, выбрать арену и начать тренировочный бой через карточку контракта. Открыть лабораторию, выбрать каждое тело и комплект, смешать предметы, снять набедренник, проверить шесть лиц. Проверить обе ориентации, хват, щит и фазы шага, удара, блока и падения. Сравнить кадры с [аудитом](docs/recovery/TECH-RECOVERY-001.md). Отдельно проверять читаемость на физическом планшете. Размер окна и эмуляция касаний этого этапа измеряются Chromium.

Для опубликованной версии сверить SHA в GitHub Actions, шаг `deploy`, игру, лабораторию и каталоги/атласы с кодом проверяемого коммита. Падение загрузки ресурсов, ошибок JS или плохой статус HTTP фиксируется отдельно.
