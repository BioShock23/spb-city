import { switchClass } from '../shared/write.ts';

interface MeterOptions {
  id: string;
  label: string;
  /** контур значка в квадрате 24 на 24 */
  icon: string;
  color: string;
}

const STYLE = `.meter{display:flex;align-items:center;gap:7px;width:200px;height:26px;margin-bottom:5px;color:var(--color);opacity:0;transition:opacity .5s}
.meter.on{opacity:1;transition-duration:.1s}
.meter svg{flex:none;box-sizing:border-box;width:26px;height:26px;padding:5px;border-radius:50%;background:#24262b;fill:currentColor}
.meter div{position:relative;flex:1;height:14px;background:rgba(14,16,19,.5);overflow:hidden}
.meter i{position:absolute;inset:0;transform:translateX(calc((var(--left) - 1)*100%))}
.meter .lost{background:#fff;transition:transform .5s .25s ease-out}
.meter .left{background:currentColor}
@media(pointer:coarse){.meter{display:inline-flex;gap:5px;width:calc(50% - 5px);max-width:150px;height:22px;margin:0 5px 5px 0;vertical-align:top}.meter svg{width:22px;height:22px;padding:4px}.meter div{height:12px}}`;

let styled = false;

/** Круглый значок и широкая полоса запаса. Потерянное разом недолго видно белым. */
export const createMeter = ({ id, label, icon, color }: MeterOptions) => {
  if (!styled) document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  styled = true;
  const element = Object.assign(document.createElement('div'), {
    id,
    className: 'meter',
    innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><div><i class="lost"></i><i class="left"></i></div>`,
  });
  element.setAttribute('role', 'meter');
  element.setAttribute('aria-label', label);
  element.style.setProperty('--color', color);
  let shown = '';

  return {
    element,
    show(left: number, visible: boolean) {
      switchClass(element, 'on', visible);
      const part = left.toFixed(3);
      if (part === shown) return;
      shown = part;
      element.setAttribute('aria-valuenow', String(Math.round(left * 100)));
      element.style.setProperty('--left', part);
    },
  };
};
