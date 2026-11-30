# Слоты, части и замер отступов

Справка к `SKILL.md`. Общие правила `use_figma` — в скилле `figma-use` (`references/component-patterns.md`, раздел «Slots»). Точные типы — `references/plugin-api-standalone.d.ts` (`SlotSettings`, `SlotNode`, `editComponentProperty`).

## Что такое слот

Слот — свойство компонента типа `SLOT`: область внутри компонента, куда в экземпляре кладут любые слои без отвязки экземпляра. В отличие от `INSTANCE_SWAP`, в слот можно положить несколько слоев и свою верстку.

Настройки слота (`SlotSettings`):

| Поле | Что делает | Для тела оболочки |
|---|---|---|
| `stretchChildOnInsert` | вставленное тянется по ширине слота | `true` |
| `displayEmptyByDefault` | пустой слот виден в новом экземпляре | `false`: по умолчанию в теле первая заготовка |
| `minChildren`, `maxChildren` | сколько слоев можно положить | не задавать; для действий шапки — `maxChildren: 2` |
| `allowPreferredValuesOnly` | только рекомендуемые экземпляры | `false` |

Ограничения:

- Слот не может быть корнем компонента — только вложенный фрейм.
- У слота нет раскладки `GRID`: только вертикальный или горизонтальный auto layout.
- Фрейм внутри другого слота нельзя сделать слотом.
- В слот нельзя положить компонент (`ComponentNode`) — только экземпляр или фрейм.
- `instance.setProperties()` слот не задает (ошибка `cannotSetSlotProperty`): в экземпляре находят узел слота и добавляют в него детей.
- `resetSlot()` есть только у настоящего `SlotNode` (тип `'SLOT'`). У фрейма, привязанного к слоту вручную, его может не быть.

## Пробный слот — до сборки

На временном компоненте проверь то, от чего зависит модель, и удали компонент:

1. `component.createSlot()` создает слот и свойство.
2. В наборе вариантов одно свойство `SLOT` связывается со слотом в каждом варианте.
3. На слот можно повесить и `BOOLEAN` видимости (`visible`). Не вышло — оберни слот во фрейм `Body` и вешай видимость на обертку.
4. Слот внутри вложенного фрейма части (действия в шапке) создается и виден в панели экземпляра.
5. В экземпляре в слот добавляется экземпляр заготовки и тянется по ширине.

Слоты не работают в файле — запасной путь: `INSTANCE_SWAP` на заглушку `_<Имя> / Slot placeholder`, заготовки — рекомендуемые экземпляры. Так и напиши в ответе.

## Слот в компоненте

```js
const body = component.createSlot();
body.name = 'Body';
body.layoutMode = 'VERTICAL';
body.layoutSizingHorizontal = 'FILL';
body.layoutSizingVertical = 'HUG';
const bodyKey = body.componentPropertyReferences.slotContentId;
```

Слот в наборе вариантов — свойство на наборе, привязка в каждом варианте:

```js
const bodyKey = set.addComponentProperty('Body', 'SLOT', '');
for (const variant of set.children) {
  const frame = variant.findOne((n) => n.name === 'Body');
  if (frame) frame.componentPropertyReferences = { ...frame.componentPropertyReferences, slotContentId: bodyKey };
}
```

Если в пробе 2 так не вышло — `createSlot()` в каждом варианте до `combineAsVariants` с одинаковым именем слоя и свойства. После объединения проверь, что свойство `Body` в наборе одно.

## Рекомендуемые заготовки и описание

```js
const presets = [/* компоненты и наборы заготовок */];
set.editComponentProperty(bodyKey, {
  description: 'Заготовка тела или свое содержимое без полей и фона',
  preferredValues: presets.map((p) => ({ type: p.type === 'COMPONENT_SET' ? 'COMPONENT_SET' : 'COMPONENT', key: p.key })),
  slotSettings: { stretchChildOnInsert: true, displayEmptyByDefault: false, allowPreferredValuesOnly: false },
});
```

Описание слота — по-русски, одной строкой: что в него кладут.

## Заполнить слот в экземпляре

Для витрины и документа:

```js
const inst = set.defaultVariant.createInstance();
const slot = inst.findAllWithCriteria({ types: ['SLOT'] }).find((n) => n.name === 'Body')
  ?? inst.findOne((n) => n.name === 'Body');
for (const child of [...slot.children]) child.remove();
const content = preset.createInstance();
slot.appendChild(content);
content.layoutSizingHorizontal = 'FILL';
```

## Открытые части

Шапка и подвал — экземпляры своих компонентов внутри главного. Чтобы их свойства были в панели экземпляра главного, открой их в каждом варианте:

```js
for (const variant of set.children) {
  for (const part of variant.findAllWithCriteria({ types: ['INSTANCE'] })) {
    if (part.name === 'Header' || part.name === 'Footer') part.isExposedInstance = true;
  }
}
```

Видимость части — `BOOLEAN` на наборе и `visible` в каждом варианте:

```js
const headerKey = set.addComponentProperty('Header', 'BOOLEAN', true);
for (const variant of set.children) {
  const header = variant.findOne((n) => n.name === 'Header');
  if (header) header.componentPropertyReferences = { ...header.componentPropertyReferences, visible: headerKey };
}
```

## Замер отступов

Поля и gap проверяют на экземплярах всех вариантов при всех сочетаниях выключаемых частей. Ожидание — по `Size`: поле сверху и снизу, gap между частями. Скрипт возвращает только ошибки.

```js
const set = await figma.getNodeByIdAsync('<id набора>');
const EXPECT = { Default: { pad: 24, gap: 16 }, Compact: { pad: 20, gap: 16 } };
const toggles = Object.keys(set.componentPropertyDefinitions)
  .filter((k) => set.componentPropertyDefinitions[k].type === 'BOOLEAN' && /^(Header|Footer|Body)#/.test(k));

function measure(inst) {
  const r = inst.absoluteBoundingBox;
  const parts = inst.children.filter((n) => n.visible).map((n) => n.absoluteBoundingBox);
  if (!parts.length) return { top: null, bottom: null, gaps: [] };
  const last = parts[parts.length - 1];
  return {
    top: Math.round(parts[0].y - r.y),
    bottom: Math.round(r.y + r.height - (last.y + last.height)),
    gaps: parts.slice(1).map((b, i) => Math.round(b.y - (parts[i].y + parts[i].height))),
  };
}

const errors = [];
for (const variant of set.children) {
  const exp = EXPECT[variant.variantProperties.Size];
  for (let mask = 0; mask < 1 << toggles.length; mask++) {
    const on = toggles.filter((_, i) => mask & (1 << i));
    if (!on.length) continue;
    const inst = variant.createInstance();
    inst.setProperties(Object.fromEntries(toggles.map((k) => [k, on.includes(k)])));
    const m = measure(inst);
    inst.remove();
    if (m.top === null) continue;
    const bad = m.top !== exp.pad || m.bottom !== exp.pad || m.gaps.some((g) => g !== exp.gap);
    if (bad) errors.push({ variant: variant.name, on: on.map((k) => k.split('#')[0]), ...m });
  }
}
return { checked: set.children.length * (1 << toggles.length), errors };
```

Числа в `EXPECT` — из модели компонента. У `State=Collapsed` тело и подвал скрыты вариантом, ожидание то же: поле сверху равно полю снизу. У `Type` без частей (обертка) проверяется только поле вокруг слота.

## Что еще проверить скриптом

- У частей и заготовок `paddingTop`, `paddingBottom` и `fills` пустые, у вложенного Title выключены `Space below` и `Space above`.
- Все `padding*`, `itemSpacing`, `cornerRadius` и заливки корня привязаны к переменным `Q.HCM Tokens` (`boundVariables`).
- Список рекомендуемых экземпляров слота совпадает со списком заготовок: `set.componentPropertyDefinitions[bodyKey].preferredValues`.
