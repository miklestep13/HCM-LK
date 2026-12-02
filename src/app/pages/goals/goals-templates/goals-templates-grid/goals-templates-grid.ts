import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { GoalTypicalTemplate } from '../../../../interface/goal';
import { Float } from '../../../../shared/ui/float/float';
import { Icon } from '../../../../shared/ui/icon/icon';
import { GoalsTemplatesState } from '../goals-templates.state';

/** Сетка карточек типовых целей (glTpls прототипа) */
@Component({
  selector: '[goals-templates-grid]',
  imports: [Icon, Float],
  host: {
    '(document:click)': 'closeMenu()',
    '(document:keydown.escape)': 'closeMenu()',
  },
  template: `
    @if (s.visible().length) {
      <div class="gltg">
        @for (t of s.visible(); track t.id) {
          <div class="c gltc">
            <div class="gltch">
              <div class="rpi" [class]="s.funcTone(t.func)">
                <app-icon name="starOut" />
              </div>
              <div class="gltct">
                <b>{{ t.title }}</b>
                <small>вес {{ t.weight }}% · группа «{{ t.group }}» · {{ s.krCountText(t.krs.length) }}</small>
              </div>
              <button
                type="button"
                class="actb dots"
                title="Действия"
                aria-label="Действия"
                (click)="toggleMenu($event, t)"
              >
                <app-icon name="dots" />
              </button>
            </div>

            <div class="gltkr">
              @for (k of t.krs; track k.title) {
                <div>
                  <span>{{ k.title }}</span>
                  <small>{{ s.krTargetText(k) }}</small>
                </div>
              }
            </div>

            <div class="bkpi">
              <span>Для кого</span>
              <b>{{ t.audience }}</b>
              <span>Автор</span>
              <b>{{ t.author }}</b>
              <span>Назначена</span>
              <b>{{ s.usesText(t.uses) }}</b>
            </div>

            <button type="button" class="btn pri blk" (click)="s.openAssign(t)">Назначить</button>
          </div>
        }
      </div>
    } @else {
      <div class="c">
        <div class="cb gt-empty">
          <div class="wipi"><app-icon name="emptyTarget" /></div>
          <b>Ничего не найдено</b>
          <small>Типовую цель можно создать заново или сделать из любой цели через меню «⋯».</small>
        </div>
      </div>
    }

    @if (menu(); as m) {
      <div class="fpop selpop gt-menu" [appFloat]="m.el" floatTrack (click)="$event.stopPropagation()">
        <div class="folist">
          <div class="foi" (click)="onDuplicate(m.tpl)">Дублировать</div>
          <div class="foi" (click)="onEdit(m.tpl)">Редактировать</div>
          <div class="foi dng" (click)="onArchive(m.tpl)">В архив</div>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoalsTemplatesGrid {
  protected readonly s = inject(GoalsTemplatesState);
  protected readonly menu = signal<{ tpl: GoalTypicalTemplate; el: HTMLElement } | null>(null);

  protected toggleMenu(e: Event, tpl: GoalTypicalTemplate): void {
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    const cur = this.menu();
    this.menu.set(cur && cur.tpl.id === tpl.id ? null : { tpl, el });
  }

  protected closeMenu(): void {
    if (this.menu()) this.menu.set(null);
  }

  protected onDuplicate(t: GoalTypicalTemplate): void {
    this.menu.set(null);
    this.s.duplicate(t);
  }

  protected onEdit(t: GoalTypicalTemplate): void {
    this.menu.set(null);
    this.s.edit(t);
  }

  protected onArchive(t: GoalTypicalTemplate): void {
    this.menu.set(null);
    this.s.archive(t);
  }
}
