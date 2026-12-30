import { SCREENS } from '../../ui/screens.ts';
import type { Healing } from './healing.ts';

const CROSS = '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>';
const STYLE = `#cure{position:fixed;z-index:2;left:50%;top:78%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;width:230px;min-height:44px;padding:0 14px 5px;border-radius:12px;overflow:hidden;background:rgba(14,16,19,.72);color:#fff;font:600 16px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none}
#cure svg,#cureb svg{fill:#3ddc84}#cure svg{width:20px;height:20px;flex:none}#cure b{flex:1;font-weight:600}#cure span{opacity:.75;font-variant-numeric:tabular-nums}
#cure i{position:absolute;left:0;right:0;bottom:0;height:5px;background:#3ddc84;transform-origin:0 50%}
#cureb{position:fixed;z-index:1;right:22px;bottom:410px;display:none;align-items:center;gap:7px;height:48px;padding:0 14px;border-radius:24px;background:rgba(18,21,25,.36);color:#fff;font:700 18px/1 system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;margin:0 env(safe-area-inset-right) env(safe-area-inset-bottom) 0}
#cureb svg{width:24px;height:24px;pointer-events:none}#cureb.held{background:#3ddc84;color:#14171a}#cureb.held svg{fill:#14171a}
@media(pointer:coarse){#cure{top:32%}#cureb.on{display:flex}}
@media(pointer:coarse) and (max-height:500px){#cure{top:27%}#cureb{right:122px;bottom:228px}}
#cure[hidden],body:is(${SCREENS},.menu,.bare,.dead,.out) :is(#cure,#cureb),body:has(#top.m) :is(#cure,#cureb){display:none}`;

/** Ход лечения и кнопка аптечки на телефоне. */
export const createScreen = (onPress: () => void) => {
  const bar = Object.assign(document.createElement('div'), { id: 'cure', hidden: true, innerHTML: `${CROSS}<b>Лечение</b><span></span><i></i>` });
  bar.setAttribute('role', 'progressbar');
  const button = Object.assign(document.createElement('button'), { id: 'cureb', innerHTML: `${CROSS}<b></b>` });
  button.setAttribute('aria-label', 'Полечиться');
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.body.append(bar, button);
  const [, , time, level] = bar.children as unknown as HTMLElement[];
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onPress();
  });

  const write = (element: Node, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  return {
    show({ active, progress, left }: Pick<Healing, 'active' | 'progress' | 'left'>, { useful, count }: { useful: boolean; count: number }) {
      bar.hidden = !active;
      if (active) {
        level.style.transform = `scaleX(${progress.toFixed(3)})`;
        write(time, `${left.toFixed(1).replace('.', ',')} с`);
      }
      button.classList.toggle('on', useful || active);
      button.classList.toggle('held', active);
      write(button.lastChild!, `${count}`);
    },
  };
};
