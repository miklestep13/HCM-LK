import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Tooltip } from '../../../../shared/ui/tooltip/tooltip';
import { GoalsSeasonsState, SeasonSortKey } from '../goals-seasons.state';

/** Аккордеоны сезонов с таблицей процедур целеполагания (glSeasons прототипа) */
@Component({
  selector: '[goals-seasons-accordion]',
  imports: [Icon, NgTemplateOutlet, Tooltip],
  template: `
    <ng-template #sh let-k="k" let-t="t">
      <button
        type="button"
        class="gs-sh"
        [class.on]="s.sort().key === k"
        [title]="
          s.sort().key !== k
            ? 'Сортировать: ' + t
            : s.sort().dir > 0
              ? t + ': по возрастанию — нажмите, чтобы по убыванию'
              : t + ': по убыванию — нажмите, чтобы по возрастанию'
        "
        (click)="s.sortBy(k)"
      >
        <span>{{ t }}</span>
        @if (s.sort().key !== k) {
          <svg viewBox="0 0 12 12" fill="none">
            <path d="M3.6 9.4V2.6M1.9 4.3 3.6 2.6l1.7 1.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M8.4 2.6v6.8M6.7 7.7l1.7 1.7 1.7-1.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        } @else if (s.sort().dir > 0) {
          <svg viewBox="0 0 12 12" fill="none" aria-label="по возрастанию">
            <path d="M6 10V2M2.8 5.2 6 2l3.2 3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        } @else {
          <svg viewBox="0 0 12 12" fill="none" aria-label="по убыванию">
            <path d="M6 2v8M2.8 6.8 6 10l3.2-3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        }
      </button>
    </ng-template>

    <div class="seaacc">
      @for (row of s.seasons(); track row.season.id) {
        <div class="seas" [class.open]="row.open">
          <div
            class="seash"
            role="button"
            tabindex="0"
            [attr.aria-expanded]="row.open"
            (click)="s.toggleSeason(row.season.id)"
            (keydown.enter)="s.toggleSeason(row.season.id)"
            (keydown.space)="$event.preventDefault(); s.toggleSeason(row.season.id)"
          >
            <span class="seac"><app-icon name="chevron" /></span>
            <b>{{ row.season.name }}</b>
            <span class="chip">{{ row.procedures.length }}</span>
            <small>{{ row.season.from }} – {{ row.season.to }}</small>
            <button type="button" class="btn raised" (click)="s.newProcedure($event, row.season)">
              Новая процедура
            </button>
          </div>

          @if (row.open) {
            <div class="seab">
              @if (row.procedures.length) {
                <div class="tw">
                  <table class="tbl rtbl seatbl">
                    <thead>
                      <tr>
                        <th class="gs-col-name" [attr.aria-sort]="s.sortAria('name')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('name'), t: 'Процедура' }" />
                        </th>
                        <th class="gs-col-type" [attr.aria-sort]="s.sortAria('periodType')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('periodType'), t: 'Тип' }" />
                        </th>
                        <th class="gs-col-per" [attr.aria-sort]="s.sortAria('period')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('period'), t: 'Период' }" />
                        </th>
                        <th class="gs-col-stage" [attr.aria-sort]="s.sortAria('stage')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('stage'), t: 'Этап' }" />
                        </th>
                        <th class="gs-col-cov" [attr.aria-sort]="s.sortAria('coverage')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('coverage'), t: 'Охват' }" />
                        </th>
                        <th class="num gs-col-ppl" [attr.aria-sort]="s.sortAria('people')">
                          <ng-container *ngTemplateOutlet="sh; context: { k: col('people'), t: 'Участников' }" />
                        </th>
                        <th class="tact"></th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (p of row.procedures; track p.id) {
                        <tr (click)="s.openGoals()">
                          <td>
                            <div class="seap">
                              <b>{{ p.name }}</b>
                              @if (p.goalsCount > 0) {
                                <small>{{ s.goalsCountText(p.goalsCount) }}</small>
                              }
                            </div>
                          </td>
                          <td class="gr">{{ p.periodType }}</td>
                          <td class="gr gs-per">{{ p.from }} – {{ p.to }}</td>
                          <td class="gs-stage">
                            <span class="bdg" [class.ok]="p.status === 'active'">{{ s.stageLabel(p) }}</span>
                          </td>
                          <td class="gs-cov">
                            @if (p.status === 'draft') {
                              <span class="sub2">—</span>
                            } @else {
                              <span class="glpb">
                                <span
                                  class="bar"
                                  [class.ok]="p.status === 'done' || p.coverage >= 100"
                                  [class.warn]="p.status === 'active' && p.coverage < 100"
                                >
                                  <i [style.width.%]="p.coverage"></i>
                                </span>
                                <b>{{ p.coverage }}%</b>
                              </span>
                            }
                          </td>
                          <td class="num" [class.gr]="!p.people">{{ p.people ? p.people : '—' }}</td>
                          <td class="tact" (click)="$event.stopPropagation()">
                            <span class="acts">
                              @if (p.status !== 'done') {
                                <button
                                  type="button"
                                  class="actb"
                                  appTip="Сменить статус"
                                  aria-label="Сменить статус"
                                  (click)="s.changeStatus($event, p)"
                                >
                                  <app-icon name="checkSquare" />
                                </button>
                              }
                              <button
                                type="button"
                                class="actb"
                                appTip="Статистика"
                                aria-label="Статистика"
                                (click)="s.showResults($event, p)"
                              >
                                <app-icon name="stats" />
                              </button>
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <div class="gs-empty">В этом сезоне нет процедур под фильтры.</div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsSeasonsAccordion {
  protected readonly s = inject(GoalsSeasonsState);
  protected col(k: SeasonSortKey): SeasonSortKey {
    return k;
  }
}
