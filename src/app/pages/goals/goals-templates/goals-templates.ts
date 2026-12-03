import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { PageHead } from '../../../shared/ui/page-head/page-head';
import { Select } from '../../../shared/ui/select/select';
import { GoalsTemplatesAssign } from './goals-templates-assign/goals-templates-assign';
import { GoalsTemplatesGrid } from './goals-templates-grid/goals-templates-grid';
import { GoalsTemplatesState } from './goals-templates.state';

/**
 * «Управление персоналом → Целеполагание → Шаблоны целей» (перенос вкладки «Типовые цели» из legacy/index.html):
 * поиск, фильтры по направлению и группе, сетка карточек типовых целей, назначение на сотрудников / подразделение / должность / компанию.
 */
@Component({
  selector: 'app-goals-templates',
  imports: [PageHead, FilterBar, Select, GoalsTemplatesGrid, GoalsTemplatesAssign],
  providers: [GoalsTemplatesState],
  template: `
    <app-page-head title="Шаблоны целей" [noBack]="true">
      <button type="button" class="btn pri" (click)="s.createNew()">Новая типовая цель</button>
    </app-page-head>

    <div class="c gt-bar">
      <app-filter-bar placeholder="Название или для кого" [(query)]="s.q" [(opened)]="s.ftOpen">
        <app-select label="Направление" allLabel="Все" [options]="s.funcs()" [(value)]="s.func" />
        <app-select label="Группа" allLabel="Все" [options]="s.groups()" [(value)]="s.group" />
      </app-filter-bar>
    </div>

    <div goals-templates-grid></div>

    <div class="c gt-note">
      <div class="cb">
        <div class="sub2">
          Типовая цель приходит в карту сотрудника с готовой формулировкой, показателями и фиксированным весом: удалить ее нельзя, вес не меняется. Цели адаптации живут в разделе «Адаптация» — там они назначаются вместе с планом новичка.
        </div>
      </div>
    </div>

    <app-goals-templates-assign />
  `,
  styleUrl: './goals-templates.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'pg pg-goals-templates' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsTemplates {
  protected readonly s = inject(GoalsTemplatesState);
}
