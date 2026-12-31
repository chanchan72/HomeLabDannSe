import { Component } from '@angular/core';

@Component({
  selector: 'hl-brand',
  template: `<img src="assets/brand.svg" alt="" width="125" height="104"><span>HomeLab <b>DannSe</b></span>`,
  styles: [
    `:host{display:grid;justify-items:center;gap:.28em;color:var(--forest);font-family:var(--font-title);font-size:clamp(1.7rem,4vw,2.3rem);font-weight:800;letter-spacing:-.065em;line-height:1.06;text-align:center}
    b{color:var(--plum)} :host(.inverse){color:var(--ivory);font-size:1.4rem;letter-spacing:-.04em}
    :host(.inverse) img{width:72px;height:60px;filter:brightness(0) invert(.95)} :host(.inverse) b{display:block;color:inherit}`,
  ],
})
export class Brand {}

