import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { goalGroup, goalLetterCap, goalLevel, goalPeriodOf, goalState, goalType } from '../../../core/demo/goals-store.service';
import { GOAL_LEVEL_BADGE, MAP_ME } from '../../../data/goals.data';
import { roleWithGrade } from '../../../data/org.data';
import { ME, ME_PHOTO } from '../../../data/people.data';
import { MygoalviewState } from '../mygoalview.state';

/**
 * Шапка цели: название и статус; сразу под ними (12px) серая метастрока «Тип: … · Уровень: … · Группа: … · Период: …»;
 * описание; 4 серые плашки — оценочный период, вес, самооценка, итоговая оценка. У руководителя (HR) — карточка сотрудника.
 */
@Component({
  selector: '[mygoalview-head]',
  template: `
    @let g = s.goal()!;
    <div class="cb">
      <div class="glvtit">
        <h2 class="glvt">{{ g.t }}</h2>
        <span class="gltags"><span class="bdg" [class]="state()[0]">{{ state()[1] }}</span></span>
      </div>
      <div class="glvmeta">
        <span>Тип: {{ type() }}</span>
        <span>Уровень: {{ lvlName() }}</span>
        <span>Группа: {{ group() || '—' }}</span>
        <span>Период: {{ per().n }}</span>
      </div>
      @if (showEmp()) {
        <div class="glemp">
          <img [src]="photo" alt="" />
          <span class="cnm"><b>{{ empName }}</b><small>{{ empRole }}</small><small>Подразделение: {{ me.unit }}</small></span>
        </div>
      }
      <div class="glvw">
        @if (descPars().length) {
          <div class="gldesc" #dsc [class.clamp]="descMore()" [class.open]="descOpen()">
            @for (p of descPars(); track $index) {
              <p>{{ p }}</p>
            }
          </div>
          @if (descMore()) {
            <button type="button" class="lnk gldmore" [attr.aria-expanded]="descOpen()" (click)="toggleDesc()">{{ descOpen() ? 'Свернуть' : 'Читать все' }}</button>
          }
        }
        <div class="glvkpi">
          <div class="glvk">
            <span class="l">Оценочный период</span>
            <b>{{ evalPer() }}</b>
          </div>
          <div class="glvk">
            <span class="l">Вес</span>
            <b>{{ (g.w || 0) + '%' }}</b>
          </div>
          <div class="glvk">
            <span class="l">Самооценка</span>
            @if (g.self?.o; as o) {
              <span class="glsv"><span class="clbg" [class]="'g' + o">{{ o }}</span>{{ cap(o) }}</span>
            } @else {
              <b>—</b>
            }
          </div>
          <div class="glvk">
            <span class="l">Итоговая оценка</span>
            @if (finalGrade(); as o) {
              <span class="glsv"><span class="clbg" [class]="'g' + o">{{ o }}</span>{{ cap(o) }}</span>
            } @else {
              <b>—</b>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  host: { class: 'c mb glvhd' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MygoalviewHead {
  protected readonly s = inject(MygoalviewState);
  /** карточка сотрудника в шапке (вид руководителя / HR) */
  readonly showEmp = input(false, { transform: booleanAttribute });
  protected readonly me = MAP_ME;
  protected readonly empName = ME[0];
  protected readonly empRole = roleWithGrade(MAP_ME.role, MAP_ME.grade);
  protected readonly photo = ME_PHOTO;
  protected readonly cap = goalLetterCap;
  private readonly lvl = computed(() => goalLevel(this.s.goal()!));
  protected readonly lvlName = computed(() => GOAL_LEVEL_BADGE[this.lvl()]);
  protected readonly type = computed(() => goalType(this.s.goal()!));
  protected readonly state = computed(() => goalState(this.s.goal()!, this.s.stage()));
  protected readonly finalGrade = computed(() => {
    const g = this.s.goal()!;
    return g.fin?.o && (g.fin.saved || this.s.stage() === 'fin') ? g.fin.o : '';
  });
  protected readonly group = computed(() => goalGroup(this.s.goal()!));
  protected readonly per = computed(() => goalPeriodOf(this.s.goal()));
  /** даты оценочного периода: начало – конец */
  protected readonly evalPer = computed(() => {
    const g = this.s.goal()! as { beg?: string; due?: string };
    const p = this.per();
    return (g.beg || p.from) + ' – ' + (g.due || p.to);
  });
  /** абзацы описания — без подписи «Описание», отступы между абзацами */
  protected readonly descPars = computed(() => {
    const g = this.s.goal()!;
    const raw = (g.d || g.krs[0]?.t || '').trim();
    return raw ? raw.split(/\n+/).map((p) => p.trim()).filter(Boolean) : [];
  });
  protected readonly descMore = signal(false);
  protected readonly descOpen = signal(false);
  private readonly dsc = viewChild<ElementRef<HTMLElement>>('dsc');
  private descMax = '';

  constructor() {
    afterNextRender(() => this.measureDesc());
    effect(() => {
      this.descPars();
      untracked(() => {
        this.descOpen.set(false);
        requestAnimationFrame(() => this.measureDesc());
      });
    });
  }

  protected toggleDesc(): void {
    const el = this.dsc()?.nativeElement;
    if (!el) return;
    const open = !this.descOpen();
    this.descOpen.set(open);
    el.style.maxHeight = open ? '' : this.descMax;
  }

  private measureDesc(): void {
    const el = this.dsc()?.nativeElement;
    if (!el) return this.descMore.set(false);
    el.style.maxHeight = '';
    const lh = parseFloat(getComputedStyle(el.querySelector('p') || el).lineHeight) || 22;
    const max = lh * 4;
    if (el.scrollHeight > max + 4) {
      this.descMax = max + 'px';
      el.style.maxHeight = this.descMax;
      this.descMore.set(true);
    } else {
      this.descMax = '';
      this.descMore.set(false);
    }
  }
}
