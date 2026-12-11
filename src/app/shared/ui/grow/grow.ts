import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * Текстовая область, которая растет вместе с текстом.
 * Сразу growRows строк (по умолчанию 6), не выше growMax (15), дальше прокрутка.
 *   <textarea class="fta" appGrow [appGrow]="text" (input)="text.set($any($event.target).value)"></textarea>
 */
@Directive({ selector: 'textarea[appGrow]' })
export class Grow {
  /** текст: пересчет высоты, когда значение пришло не с клавиатуры */
  readonly appGrow = input<unknown>();
  readonly growRows = input(6);
  readonly growMax = input(15);
  private readonly ta = inject<ElementRef<HTMLTextAreaElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      this.appGrow();
      this.fit();
    });
  }

  private fit(): void {
    const ta = this.ta;
    const cs = getComputedStyle(ta);
    const line = parseFloat(cs.lineHeight) || 18;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const border = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const min = this.growRows() * line + pad + border;
    const max = this.growMax() * line + pad + border;
    const prev = ta.style.height;
    ta.style.height = 'auto';
    const content = ta.scrollHeight + border;
    ta.style.height = prev;
    const h = Math.min(Math.max(content, min), max);
    ta.style.overflowY = content > max + 1 ? 'auto' : 'hidden';
    ta.style.resize = 'none';
    ta.style.height = h + 'px';
  }
}
