import { Component, input } from '@angular/core';

@Component({
  selector: 'hl-icon',
  template: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use [attr.href]="\'assets/icons.svg#\' + name()"/></svg>',
  styles: [':host{display:inline-flex;width:1.25em;height:1.25em;flex:none}svg{width:100%;height:100%}'],
})
export class Icon {
  readonly name = input.required<string>();
}
