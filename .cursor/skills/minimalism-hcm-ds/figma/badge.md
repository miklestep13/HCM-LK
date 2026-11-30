# Badge — спецификация компонента и сборка в Figma

Источник: Figma «Q.HCM-components» (`RNiVz75ZZ0mNKJxcVYNMVq`), набор **Badge**, node `1:333`, страница Badge
(`369:6204`): витрина `579:4141`, правила использования `369:6206`. Сверка 20.11.2026. Размеры в px. В CSS — токены
`--q-badge-*` (`assets/badge.css`). Правила выбора — `components/badge.md`.

## 1. Варианты и свойства

12 вариантов: `Type` × `Size`.

| Свойство Figma | Вид | Значения | По умолчанию | CSS |
|---|---|---|---|---|
| `Type` | вариант | Neutral, Info, Success, Warning, Error, Accent | Neutral | `.q-badge` / `--info` / `--success` / `--warning` / `--error` / `--accent` |
| `Size` | вариант | M, S | M | по умолчанию / `.q-badge--sm` |
| `Label` | текст | любой | `Label` | текст бейджа |
| `Show icon` | boolean | true, false | false | `.q-badge__icon` |
| `Icon` | instance swap | иконки Q.Icons | pi-info-circle | класс иконки |

- Ширина не вариант: по умолчанию Hug. В столбце статуса таблицы ширину экземпляра задают Fixed 160 или Fill по ячейке.
- Предпочтительные иконки `Icon`: pi-info-circle, pi-check-circle, pi-clock, pi-exclamation-triangle, pi-times-circle,
  pi-circle-fill.

## 2. Токены (Q.HCM Tokens / Color)

| Type | Фон | Текст и иконка |
|---|---|---|
| Accent | `color/badge/default/background` | `color/badge/default/foreground` |
| Neutral | `color/badge/neutral/background` | `color/badge/neutral/foreground` |
| Info | `color/background/info-subtle` | `color/text/info` |
| Success | `color/badge/success/background` | `color/badge/success/foreground` |
| Warning | `color/badge/warning/background` | `color/badge/warning/foreground` |
| Error | `color/badge/error/background` | `color/badge/error/foreground` |

- Info — шкала info (голубой), а не брендовый синий: бейдж не путают со ссылкой и выбранным элементом.
- Текст — стиль `UI/Description 1 Bold` (Open Sans 12/16).
- Радиус — `radius/badge` (6). Отступы — `scale/space/*`.

## 3. Геометрия

- Горизонтальный auto layout, выравнивание по центру, промежуток 4 между иконкой и текстом.
- M: высота 24 (Hug), отступы 4 · 8 (`scale/space/4`, `scale/space/8`).
- S: высота 20 (Fixed), отступы 0 · 8, текст по центру.
- Иконка: 12 × 12, слева от текста, цвет — токен текста своего типа; скрыта, пока `Show icon` = false.
- Текст: одна строка, Hug, усечение ENDING. Срабатывает, когда у экземпляра задана ширина, а текст переключен на Fill.

## 4. Поведение

- Интерактивных состояний нет: бейдж не нажимается.
- «Идет сейчас» — Type=Error, `Show icon` = true, `Icon` = pi-circle-fill.

## 5. Открытые вопросы

- **Стиль `UI/Badge` не заведен** в Q.HCM Tokens: используется `UI/Description 1 Bold` (вес 600 вместо 500 в верстке).
- **Нет токенов** для размера иконки 12 и высоты 20.
- **Контраст.** `color/badge/warning` в light (4,30) и `color/badge/error` в dark (3,78) ниже 4,5.
- **`color/badge/info/*`** ссылается на primary (брендовый синий) — перевести на info/50 и info/900 и привязать Info к нему.
- **Имя токена Accent** в библиотеке — `color/badge/default/*`; переименовать в `color/badge/accent/*`.

## 6. Сборка в Figma (агент через Figma MCP)

1. Набор в файле компонентов — `figma.getNodeByIdAsync('1:333')`; из другого файла — импорт по key набора.
2. Вариант — `inst.setProperties({ Type: 'Neutral', Size: 'M' })`.
3. Текст — `inst.setProperties({ 'Label#235:0': 'Утверждено' })`. Слой `Text` не правят напрямую.
4. Иконка — `inst.setProperties({ 'Show icon#578:0': true, 'Icon#578:6': iconComponentId })`.
5. В таблице — ячейка `Table / Cell`, `Type=Badge` (`table.md`): экземпляр растянут на ширину ячейки (Fill), текст по
   центру. Текст длиннее — расширить все ячейки столбца одинаково.
6. Цвета не переопределять: цвет задается только свойством `Type`.
