# Оболочки контента на рынке

Справка к `SKILL.md`: как другие дизайн-системы называют блок «шапка — тело — подвал» и что из этого берем в Q.HCM. Ссылки — для проверки; перед решением открой нужную.

## Названия

| Система | Название | Устройство |
|---|---|---|
| Ozon | Island, IslandGroup | Белые острова на сером фоне; IslandGroup — серая подложка с заголовком группы. Референс — `assets/ozon-island.png` |
| Taiga UI (Т-Банк) | Island → Card | `TuiIsland` убран в v5.0; вместо него `tuiCardLarge` с `tuiHeader` и поверхностью `tuiSurface` |
| Gravity UI (Яндекс) | Card | `type`: container, action, selection; `view`: outlined, filled, raised, clear; размеры M, L |
| SAP Fiori, Integration Cards (порталы, Work Zone) | Card | Шапка обязательна (ее можно скрыть визуально, но не для читалки экрана): обычная или с числом. Тело по типу: List, Table, Object, Analytical, Timeline, Calendar. Подвал — действия и ссылки |
| Salesforce Lightning | Card (`lightning-card`) | Слоты: заголовок, действия, тело, подвал («Показать все»). Тело по умолчанию без полей — для таблиц во всю ширину |
| Microsoft Fluent 2 | Card | CardHeader, CardPreview, тело, CardFooter; все части необязательны; вертикальная и горизонтальная; вид: filled, filled-alternative, outline, subtle |
| Material 3 | Card | elevated, filled, outlined |
| IBM Carbon | Tile | base, clickable, selectable, expandable |
| Shopify Polaris | Card + Box | Card — поверхность с полями; старая LegacyCard — секции и действия в подвале |
| Atlassian | — | Отдельной карточки нет: примитив Box с уровнем поверхности |
| VK UI | Group, Card, CardGrid | Group — секция с шапкой Header; Card — плитка в CardGrid |
| PrimeNG | Panel, Card | Panel: header, content, footer, сворачивается; Card: header, title, subtitle, content, footer |
| Портальные платформы | Portlet, Web part, Widget, Dashlet | Блок портала со своим источником данных; на экране — та же оболочка |

## Что общего

- **Анатомия одинаковая:** шапка (заголовок, подзаголовок, действия справа) → тело → подвал (второстепенные действия, ссылка «Все», подпись). Все части, кроме тела, необязательны.
- **Тело — свободная область.** В коде это слот (`children`, `ng-content`, default slot). Заготовки содержимого — отдельные компоненты: SAP описывает их как типы тела, Salesforce и Fluent — как содержимое по выбору.
- **Вид поверхности — свойство,** а не отдельный компонент: filled, outlined, raised у Gravity, Fluent, Material.
- **Кликабельная карточка — отдельный тип или компонент** (Gravity `type=action`, Carbon clickable tile). Кнопки внутри кликабельной карточки не ставят.
- **«Island» как название уходит:** Taiga заменила его на Card, Ozon держит Island и IslandGroup. Card в большинстве систем — общее название поверхности с частями.
- **«Widget», «Portlet», «Web part»** — названия по смыслу (блок портала с данными), а не по виду.

## Что берем в Q.HCM

- **Название.** В Q.HCM оболочка называется Container («Контейнер»): компонент `Container` в DS-Q.HCM. Слово «остров» не используем; класс `.q-island` остался только в коде прототипа. Виджет — роль контейнера, а не другой вид. Card оставляем для карточки сетки (мероприятие, сообщество, товар).
- **Анатомия.** Header → Body → Footer, все части выключаются, тело — слот. Как у Fluent, Salesforce и SAP.
- **Заготовки тела.** Как типы тела SAP: список, таблица, ключевые значения, показатели, текст, прогресс, пусто — только те, что повторяются в прототипе.
- **Шапка обязательна по смыслу.** Если заголовок не нужен визуально — у блока все равно есть название для читалки экрана (как у SAP). В Figma это подпись в описании, в коде — `aria-label`.
- **Без серой группы.** IslandGroup из Ozon не переносим: у нас нет серой подложки. Группа — заголовок раздела над сеткой контейнеров.
- **Вид поверхности один:** белый фон, без рамки и тени, как `.c` прототипа. Рамка и тень появляются, только если это решит пользователь.
- **Открытый вопрос:** таблица в контейнере — в полях или во всю ширину (как тело Salesforce без полей). Решает прототип: посмотри контейнеры с таблицей (`.tw` внутри `.cb`).

## Ссылки

- Ozon — референс пользователя: `assets/ozon-island.png`.
- Taiga UI, v5.0.0: https://github.com/taiga-family/taiga-ui/releases/tag/v5.0.0
- Gravity UI, Card: https://gravity-ui.com/components/uikit/card и https://gravity-ui.com/design/guides/card
- SAP Integration Cards, шапки: https://ui5.sap.com/test-resources/sap/ui/integration/demokit/cardExplorer/webapp/topics/learn/headers.html
- SAP, обзор Integration Cards: https://community.sap.com/t5/technology-blog-posts-by-sap/declarative-ui-integration-cards-consistent-framework-with-flexible-content/ba-p/14320024
- Salesforce, `lightning-card`: https://developer.salesforce.com/docs/platform/lightning-component-reference/guide/lightning-card.html
- Fluent 2, Card: https://fluent2.microsoft.design/components/web/react/core/card/usage
- Material 3, Cards: https://m3.material.io/components/cards/overview
- Carbon, Tile: https://carbondesignsystem.com/components/tile/usage/
- Polaris, Card: https://polaris-react.shopify.com/components/layout-and-structure/card
- Atlassian, Box: https://atlassian.design/components/primitives/box/examples
- VK UI, Group: https://vkui.io/components/group/
- PrimeNG: https://primeng.org/panel и https://primeng.org/card
- Figma, слоты: https://help.figma.com/hc/en-us/articles/38231200344599-Create-and-use-slots-to-build-flexible-components-in-Figma-Design
- Figma Plugin API, слоты: https://developers.figma.com/docs/plugins/updates/2026/06/10/update/
