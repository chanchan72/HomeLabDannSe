import { Component } from '@angular/core';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

@Component({
  selector: 'hl-access-layout',
  imports: [Brand, Icon],
  template: `
    <main class="access">
      <div class="access-photo" aria-hidden="true"></div>
      <div class="access-content">
        <header>
          <hl-brand />
          <p>Bienvenidos a casa</p>
          <div class="ornament" aria-hidden="true"><hl-icon name="heart"/><hl-icon name="heart"/></div>
        </header>
        <ng-content />
      </div>
    </main>
  `,
  styles: [`
    :host{min-height:100dvh;display:grid;place-items:center;padding:clamp(.75rem,3vw,2.5rem);background:radial-gradient(ellipse at 35% 18%,#e7ebe1,var(--canvas))}
    .access{width:min(100%,56rem);min-height:min(46rem,90dvh);display:grid;grid-template-columns: .96fr 1fr;background:var(--ivory);border-radius:var(--radius-lg);overflow:hidden;box-shadow:var(--shadow)}
    .access-photo{background:url('/assets/login.jpg') center 53%/cover}
    .access-content{display:flex;flex-direction:column;justify-content:center;padding:clamp(1.5rem,4.2vw,3.6rem)}
    header{text-align:center;margin-bottom:clamp(1.4rem,3vw,2.6rem)}
    header p{color:var(--forest);font-size:1.15rem;letter-spacing:.035em;margin:.6rem 0 1rem}
    .ornament{display:flex;align-items:center;justify-content:center;gap:.11rem;color:var(--forest)}
    .ornament::before,.ornament::after{content:'';width:22%;height:1px;background:var(--forest);margin:0 .65rem;opacity:.7}
    .ornament hl-icon{fill:currentColor}.ornament hl-icon:last-child{color:var(--plum)}
    @media(max-width:600px){.access{min-height:auto;grid-template-columns:1fr;max-width:30rem}.access-photo{height:clamp(6.5rem,25vw,11rem);background-position:center 47%}.access-content{padding:1.4rem 1.5rem 2rem}}
  `],
})
export class AccessLayout {}
