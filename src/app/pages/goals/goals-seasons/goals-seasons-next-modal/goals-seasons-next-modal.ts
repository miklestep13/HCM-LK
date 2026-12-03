import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Modal } from '../../../../shared/ui/modal/modal';
import { GoalsSeasonsState } from '../goals-seasons.state';

/** Модальное окно «Перевести процедуру на следующий этап» (glNextStage прототипа) */
@Component({
  selector: 'app-goals-seasons-next-modal',
  imports: [Modal],
  template: `
    <app-modal
      title="Перевести процедуру на следующий этап"
      panel="glmsm"
      [open]="!!s.nextModalProc()"
      (openChange)="$event ? null : s.closeNextModal()"
    >
      @if (s.nextModalProc(); as p) {
        @let cur = s.currentStage(p);
        @let nxt = s.nextStage(p);
        <div class="kv">
          <span>Процедура</span>
          <b>{{ p.name }}</b>
        </div>
        <div class="kv">
          <span>Сейчас</span>
          <b>{{ cur ? cur.name + ' (до ' + cur.to + ')' : '—' }}</b>
        </div>
        <div class="kv">
          <span>Следующий этап</span>
          <b>{{ nxt ? nxt.name + ' (' + nxt.from + ' – ' + nxt.to + ')' : 'Завершение процедуры' }}</b>
        </div>
        <div class="kv">
          <span>Целей в процедуре</span>
          <b>{{ p.goalsCount }}</b>
        </div>

        @if (p.badGoalsCount && p.badGoalsCount > 0) {
          <div class="s2risk gs-risk">
            <span class="ald or"></span>
            <div>
              <b>Есть цели с незаполненными данными ({{ p.badGoalsCount }})</b>
              <p>Они тоже перейдут на следующий этап. Лучше дозаполнить их до перевода или напомнить владельцам.</p>
            </div>
          </div>
        } @else {
          <p class="gs-oknote">Все цели прошли проверку.</p>
        }

        <div class="mdlf glmf">
          <button type="button" class="btn raised" (click)="s.closeNextModal()">Отменить</button>
          <button type="button" class="btn pri" (click)="s.confirmNextStage()">
            {{ p.goalsCount ? 'Перевести ' + p.goalsCount : 'Перевести' }}
          </button>
        </div>
      }
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsSeasonsNextModal {
  protected readonly s = inject(GoalsSeasonsState);
}
