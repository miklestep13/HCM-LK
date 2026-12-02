import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { FilterBar } from '../../../shared/ui/filter-bar/filter-bar';
import { PageHead } from '../../../shared/ui/page-head/page-head';
import { Select } from '../../../shared/ui/select/select';
import { GoalsSeasonsAccordion } from './goals-seasons-accordion/goals-seasons-accordion';
import { GoalsSeasonsNextModal } from './goals-seasons-next-modal/goals-seasons-next-modal';
import { GoalsSeasonsState } from './goals-seasons.state';

/**
 * «Управление персоналом → Целеполагание → Сезоны» (перенос вкладки «Сезоны» из legacy/index.html):
 * поиск, фильтры по типу периода и статусу, аккордеоны сезонов с таблицей процедур и окном перевода этапа.
 */
@Component({
  selector: 'app-goals-seasons',
  imports: [PageHead, FilterBar, Select, GoalsSeasonsAccordion, GoalsSeasonsNextModal],
  providers: [GoalsSeasonsState],
  template: `
    <app-page-head title="Сезоны" [noBack]="true" />
    <div class="c gs-card">
      <app-filter-bar placeholder="Найти процедуру" [(query)]="s.q" [(opened)]="s.ftOpen">
        <app-select label="Тип периода" allLabel="Все" [options]="s.periodTypes" [(value)]="s.periodType" />
        <app-select label="Статус" allLabel="Все" [options]="s.statuses" [(value)]="s.status" />
      </app-filter-bar>
      <div class="cb gs-body" goals-seasons-accordion></div>
    </div>
    <app-goals-seasons-next-modal />
  `,
  styleUrl: './goals-seasons.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'pg pg-goals-seasons' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsSeasons {
  protected readonly s = inject(GoalsSeasonsState);
}
