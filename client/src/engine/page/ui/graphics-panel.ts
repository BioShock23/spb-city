import { cityGraphics } from '../driving/graphics.ts';
import {
  graphicsSettingDefs,
  gs,
  heavySettingThresholds,
  isUserChanged,
  qualityLevelNames,
  resetAllSettings,
  resetSetting,
  settingDependencies,
} from './graphics-settings.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { FrameCounters } from '../boot/quality-level.ts';
import type { GraphicsSettingDef } from './graphics-settings.ts';

/** стили панели настроек графики */
const graphicsPanelCss = `#gp{position:fixed;z-index:4;right:16px;top:74px;bottom:16px;width:392px;display:flex;flex-direction:column;border-radius:14px;background:rgba(18,21,25,.93);transform:translateX(24px);opacity:0;visibility:hidden;transition:opacity .16s,transform .16s,visibility .16s;overflow:hidden;font-size:14px}
#gp.on{opacity:1;transform:none;visibility:visible}#gp header{display:flex;align-items:center;gap:8px;padding:12px 10px 8px 16px}#gp h3{margin:0;font-size:18px;font-weight:650;flex:1}#gp h4{margin:16px 0 4px;font-size:13px;font-weight:600;color:#ffce54}
#gp button{display:flex;align-items:center;justify-content:center;border-radius:8px}#gp .x{width:38px;height:38px}#gp .x:hover,#gp .t:hover{background:rgba(255,255,255,.12)}#gp .t{height:34px;padding:0 10px;color:#e4e7ea;gap:7px}
#gp .sg{display:flex;gap:2px;padding:3px;border-radius:10px;background:rgba(255,255,255,.1)}#gp .sg button{height:29px;padding:0 9px;font-size:13px;white-space:nowrap;gap:5px;flex:1 1 auto}#gp .gr.g4 .sg{display:grid;grid-template-columns:repeat(4,1fr)}#gp .sg button:hover{background:rgba(255,255,255,.12)}#gp .sg button.on{background:#fff;color:#14171a}#gp .lv{margin:0 14px}#gp .lv button{height:36px;padding:0 4px;font-size:14px;font-weight:600}
#gp .st{display:flex;align-items:center;min-height:34px;margin:6px 14px 0 17px;font-size:13px;color:#c3c8cd}#gp .st span{flex:1}
#gp .ls{flex:1;overflow:auto;overscroll-behavior:contain;padding:0 14px 14px 17px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.3) transparent;border-top:1px solid rgba(255,255,255,.1)}
.gr{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;min-height:40px;padding:4px 0}.gr .n{display:flex;align-items:center;gap:6px;min-width:0}.gr .sg{margin-left:auto}.gr.w .sg{width:100%;margin:0}.gr .u{width:24px;height:24px;opacity:0;pointer-events:none;color:#ffce54}.gr .u svg{width:16px;height:16px}.gr.ch .u{opacity:1;pointer-events:auto}.gr .u:hover{background:rgba(255,255,255,.14)}.gr.ch .n>span{color:#ffce54}
#gp .hv{display:inline-block;width:6px;height:6px;border-radius:50%;background:#ff8a4c;flex:none}#gp .lg{display:flex;align-items:center;gap:7px;margin:14px 0 0;font-size:12.5px;color:#c3c8cd}
.gr input{-webkit-appearance:none;appearance:none;flex:1 1 90px;min-width:90px;height:26px;margin:0;background:none;cursor:pointer}.gr input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(90deg,#fff var(--v),rgba(255,255,255,.24) var(--v))}.gr input::-moz-range-track{height:4px;border-radius:2px;background:linear-gradient(90deg,#fff var(--v),rgba(255,255,255,.24) var(--v))}.gr input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-6px;border-radius:50%;background:#fff}.gr input::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:#fff}.gr input:focus-visible{outline-offset:0;border-radius:6px}.gr output{min-width:42px;text-align:right;font-variant-numeric:tabular-nums}
.gr.r .n{width:172px}.gr.no{opacity:.45}#gp footer{padding:9px 17px 11px;border-top:1px solid rgba(255,255,255,.1);font-size:12.5px;line-height:1.5;color:#c3c8cd;font-variant-numeric:tabular-nums}#gp footer b{color:#fff;font-weight:600}#gp footer div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gpon #mini,.gpon #jump,.gpon #down,.bare #gp{visibility:hidden!important}@media(max-width:1500px){.gpon #hint{visibility:hidden}}
@media(max-width:820px){#gp{left:0;right:0;top:auto;bottom:0;width:auto;height:min(56vh,520px);border-radius:18px 18px 0 0;transform:translateY(30px)}#gp footer{padding-bottom:calc(11px + env(safe-area-inset-bottom))}.gpon #bot,.gpon #joy,.gpon #metro,.gpon #tram,.gpon #osm,#top.m~#osm{visibility:hidden!important}#gp .sg button{height:36px;font-size:14px}#gp .lv button{height:40px;font-size:14px}.gr{min-height:46px}.gr input{height:36px}.gr .u{width:32px;height:32px}.gr input::-webkit-slider-thumb{width:22px;height:22px;margin-top:-9px}}
@media(pointer:coarse) and (max-height:500px){#gp{left:auto;right:0;top:0;bottom:0;height:auto;width:min(392px,56vw);border-radius:14px 0 0 14px}#gp header{padding:6px 8px 4px 16px}#gp footer{padding:5px 17px}#gp footer div+div,.gpon #top .g{display:none}.gpon #note,.gpon #hint,.gpon #osm{visibility:hidden}}
@media(prefers-reduced-motion:reduce){#gp{transition:none}}`;

const makeSvgIcon = (pathData: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${pathData}"/></svg>`;

const resetIcon = makeSvgIcon('M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z');

const closeIcon = makeSvgIcon('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z');

const createElement = (tag: string, className?: string, html?: string) => {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (html !== undefined) {
    element.innerHTML = html;
  }
  return element;
};

const formatRussianNumber = (number: number, digits = 0) =>
  number.toLocaleString('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const pluralRussian = (count: number, one: string, few: string, many: string) =>
  count % 10 == 1 && count % 100 != 11 ? one : count % 10 > 1 && count % 10 < 5 && (count % 100 < 12 || count % 100 > 14) ? few : many;

/** панель настроек графики и выпадающие меню */
export type GraphicsPanel = ReturnType<typeof createGraphicsPanel>;

/** чем панель управляет в игре */
export interface GraphicsHost {
  touch: boolean;
  getQualityLevel: () => number;
  auto: () => unknown;
  /** номер уровня или 'a': подбирать самой */
  level: (level: number | string) => void;
  set: (key: string, value: number) => void;
  apply: (key?: string) => void;
  dpr: () => number;
  getSettingValue: (key: string) => number;
  hide: () => void;
  watch: (isWatching: boolean) => void;
  stat: () => FrameCounters;
}

/** панель помнит свои части: подвал, строку состояния и ряд уровней */
type PanelElement = HTMLElement & { f: HTMLCollection; st: HTMLElement; lv: HTMLElement };

interface PanelRow {
  definition: GraphicsSettingDef;
  key: string;
  r: HTMLElement;
  /** у выбора из вариантов это div с кнопками */
  control: HTMLInputElement;
  out: HTMLElement | undefined;
  isChoice: boolean;
}

export function createGraphicsPanel(host: GraphicsHost) {
  let panel: PanelElement | null = null;
  let rows: PanelRow[] = [];
  let isOpen = false;
  let statsTimer: number | ReturnType<typeof setTimeout> = 0;
  const doc = document;
  const body = doc.body;
  const isChoice = (definition: GraphicsSettingDef) => typeof definition[2][0] == 'string';
  const currentValue = (key: string) => host.getSettingValue(key);
  const formatValue = (definition: GraphicsSettingDef, amount: number) =>
    definition[0] == 'res'
      ? Math.round((amount * 100) / host.dpr()) + ' %'
      : (definition[2][0] as number) < 0
        ? (amount > 0 ? '+' : amount < 0 ? '−' : '') + formatRussianNumber(Math.abs(amount), 1)
        : Math.round(amount * 100) + ' %';
  const buildPanel = () => {
    body.append(
      Object.assign(createElement('style'), {
        textContent: graphicsPanelCss,
      }),
    );
    panel = createElement('aside') as PanelElement;
    panel.id = 'gp';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Настройки графики');
    panel.hidden = false;
    const header = createElement('header', '', '<h3>Графика</h3>');
    const hideButtonsButton = createElement('button', 't', 'Убрать кнопки<kbd>H</kbd>');
    const closeButton = createElement('button', 'x', closeIcon);
    if (host.touch) {
      hideButtonsButton.textContent = 'Убрать кнопки';
    }
    hideButtonsButton.onclick = () => {
      togglePanel(false);
      host.hide();
    };
    closeButton.setAttribute('aria-label', 'Закрыть');
    closeButton.onclick = () => togglePanel(false);
    header.append(hideButtonsButton, closeButton);
    let swipeStartY: number | null = null;
    header.onpointerdown = (pointer) => {
      swipeStartY = (pointer.target as Element).closest('button') ? null : pointer.clientY;
      if (swipeStartY != null) {
        header.setPointerCapture(pointer.pointerId);
      }
    };
    header.onpointerup = (pointer) => {
      if (swipeStartY != null && innerWidth <= 820 && pointer.clientY - swipeStartY > 40) {
        togglePanel(false);
      }
      swipeStartY = null;
    };
    header.style.touchAction = 'none';
    const levelBar = createElement('div', 'sg lv');
    levelBar.setAttribute('role', 'group');
    ['Авто', ...qualityLevelNames.map((levelName) => levelName[0].toUpperCase() + levelName.slice(1))].forEach((label, i) => {
      const levelButton = createElement('button', '', label);
      levelButton.dataset.q = (i ? i - 1 : 'a') as string;
      levelButton.onclick = () => {
        host.level(i ? i - 1 : 'a');
        syncPanel();
      };
      levelBar.append(levelButton);
    });
    const statusLine = createElement('div', 'st', '<span></span>');
    const resetButton = createElement('button', 't', 'Сбросить всё');
    resetButton.onclick = () => {
      resetAllSettings(host.getQualityLevel());
      host.apply();
      syncPanel();
    };
    statusLine.append(resetButton);
    const list = createElement('div', 'ls');
    let groupName = '';
    rows = [];
    for (const definition of graphicsSettingDefs) {
      const key = definition[0];
      if (definition[4] != groupName) {
        groupName = definition[4];
        list.append(createElement('h4', '', groupName));
      }
      const row = createElement('div', 'gr');
      const title = createElement('div', 'n', `<span>${definition[1]}</span>`);
      const undoButton = createElement('button', 'u', resetIcon);
      const isOptions = isChoice(definition);
      let control: HTMLInputElement;
      let output: HTMLElement | undefined;
      undoButton.title = 'Вернуть как в наборе';
      undoButton.setAttribute('aria-label', definition[1] + ': вернуть как в наборе');
      undoButton.onclick = () => {
        resetSetting(key, host.getQualityLevel());
        host.apply(key);
        syncPanel();
      };
      title.append(undoButton);
      row.append(title);
      if (isOptions) {
        control = createElement('div', 'sg') as HTMLInputElement;
        control.setAttribute('role', 'group');
        control.setAttribute('aria-label', definition[1]);
        (definition[2] as string[]).forEach((label: string, i: number) => {
          const optionButton = createElement(
            'button',
            '',
            label +
              (heavySettingThresholds[key] !== undefined && i >= heavySettingThresholds[key]
                ? '<i class="hv" title="Заметно грузит видеокарту"></i>'
                : ''),
          );
          optionButton.onclick = () => {
            host.set(key, i);
            syncPanel();
          };
          control.append(optionButton);
        });
        if (definition[2].join('').length + definition[2].length * 3 + definition[1].length * 1.1 > 39) {
          row.classList.add('w');
        }
        if (definition[2].length > 4) {
          row.classList.add('g4');
        }
      } else {
        row.classList.add('r');
        control = createElement('input') as HTMLInputElement;
        control.type = 'range';
        control.min = definition[2][0] as string;
        control.max = definition[2][1] as string;
        control.step = definition[2][2] as string;
        control.setAttribute('aria-label', definition[1]);
        output = createElement('output');
        if (heavySettingThresholds[key] !== undefined) {
          title.insertBefore(createElement('i', 'hv'), undoButton).title = 'Заметно грузит видеокарту';
        }
        let applyTimer: number | ReturnType<typeof setTimeout> = 0;
        control.oninput = () => {
          const chosen = +control.value;
          if (key == 'res') {
            output!.textContent = formatValue(definition, chosen);
            paintSlider(control);
            clearTimeout(applyTimer);
            applyTimer = setTimeout(() => {
              host.set(key, chosen);
              syncPanel();
            }, 140);
          } else {
            host.set(key, chosen);
            syncPanel();
          }
        };
        control.onpointerup = () => control.blur();
      }
      row.append(control);
      if (output) {
        row.append(output);
      }
      list.append(row);
      rows.push({
        definition,
        key,
        r: row,
        control,
        out: output,
        isChoice: isOptions,
      });
    }
    list.append(createElement('p', 'lg', '<i class="hv"></i>заметно грузит видеокарту'));
    const footer = createElement('footer', '', '<div></div><div></div><div></div>');
    panel.append(header, levelBar, statusLine, list, footer);
    panel.addEventListener('click', (click) => {
      if (click.detail > 0) {
        (click.target as Element).closest?.('button')?.blur();
      }
    });
    panel.addEventListener('pointerdown', (pointer) => pointer.stopPropagation());
    body.append(panel);
    panel.f = footer.children;
    panel.st = statusLine;
    panel.lv = levelBar;
    panel.offsetWidth;
  };
  const paintSlider = (slider: HTMLInputElement) =>
    slider.style.setProperty('--v', (((slider.value as unknown as number) - (slider.min as unknown as number)) / ((slider.max as unknown as number) - (slider.min as unknown as number))) * 100 + '%');
  const syncPanel = () => {
    if (!panel) {
      return;
    }
    const level = host.getQualityLevel();
    const isAuto = host.auto();
    for (const button of panel.lv.children as HTMLCollectionOf<HTMLElement>) {
      const isActive = button.dataset.q == ((isAuto ? 'a' : level) as string);
      button.classList.toggle('on', isActive);
      button.setAttribute('aria-pressed', isActive as unknown as string);
    }
    let changedCount = 0;
    for (const row of rows) {
      const isChanged = (isUserChanged as (key: string, level: number) => boolean)(row.key, level);
      changedCount += isChanged as unknown as number;
      row.r.classList.toggle('ch', isChanged);
      {
        const dependency = settingDependencies[row.key];
        if (dependency) {
          const isBlocked = gs[dependency[0]] != dependency[1];
          row.r.classList.toggle('no', isBlocked);
          row.r.title = isBlocked ? dependency[2] : '';
        }
      }
      const current = currentValue(row.key);
      if (row.isChoice) {
        [...row.control.children].forEach((button, i) => {
          button.classList.toggle('on', i == current);
          button.setAttribute('aria-pressed', (i == current) as unknown as string);
        });
      } else {
        if (doc.activeElement != row.control || +row.control.value != current) {
          row.control.value = current as unknown as string;
        }
        paintSlider(row.control);
        row.out!.textContent = formatValue(row.definition, current);
      }
    }
    const changedText = changedCount
      ? `, ${changedCount} ${pluralRussian(changedCount, 'пункт изменён', 'пункта изменено', 'пунктов изменено')}`
      : '';
    panel.st.firstChild!.textContent =
      (cityGraphics ? 'Город · ' : '') +
      (isAuto ? 'Город сам подбирает. Сейчас ' + qualityLevelNames[level] : 'Набор: ' + qualityLevelNames[level]) + changedText;
    (panel.st.lastChild as HTMLElement).style.display = changedCount ? '' : 'none';
  };
  const showStats = () => {
    const stats = host.stat();
    if (!(!panel || !stats)) {
      panel.f[0].innerHTML = `<b>${stats.fps}</b> \u043A/\u0441, \u043A\u0430\u0434\u0440 <b>${formatRussianNumber(stats.frameMs, 1)}</b> \u043C\u0441${stats.gpu ? `: \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0430 <b>${formatRussianNumber(stats.gpu, 1)}</b>` : ''}${stats.cpu ? `, \u043F\u0440\u043E\u0446\u0435\u0441\u0441\u043E\u0440 <b>${formatRussianNumber(stats.cpu, 1)}</b>` : ''}`;
      panel.f[1].innerHTML = `<b>${stats.w}\xD7${stats.h}</b> \u0442\u043E\u0447\u0435\u043A, <b>${formatRussianNumber(stats.triangles / 1000000, 1)}</b> \u043C\u043B\u043D \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432, \u0432\u044B\u0437\u043E\u0432\u043E\u0432 ${stats.calls}`;
      panel.f[2].textContent = stats.name;
    }
  };
  const togglePanel = (wantOpen?: boolean) => {
    wantOpen = wantOpen ?? !isOpen;
    if (wantOpen != isOpen) {
      if (!panel) {
        if (!wantOpen) {
          return;
        }
        buildPanel();
      }
      isOpen = wantOpen;
      openMenu();
      if (wantOpen) {
        doc.exitPointerLock?.();
      }
      panel!.classList.toggle('on', wantOpen);
      body.classList.toggle('gpon', wantOpen);
      doc.querySelector('#bq')!.classList.toggle('on', wantOpen);
      doc.querySelector('#top')!.classList.remove('m');
      host.watch(wantOpen);
      clearInterval(statsTimer);
      if (wantOpen) {
        syncPanel();
        showStats();
        statsTimer = setInterval(showStats, 500);
      }
    }
  };
  const menus = [...doc.querySelectorAll<HTMLElement>('.mn')];
  const openMenu = (menu?: HTMLElement) => {
    if (menu) {
      doc.querySelector('#toast')!.classList.remove('on');
    }
    for (const other of menus) {
      const shouldOpen = other == menu && !other.classList.contains('op');
      other.classList.toggle('op', shouldOpen);
      other.firstElementChild!.setAttribute('aria-expanded', shouldOpen as unknown as string);
      if (shouldOpen) {
        const dropdown = other.lastElementChild as HTMLElement;
        dropdown.style.right = '';
        dropdown.style.left = '';
        if (dropdown.getBoundingClientRect().left < 8) {
          dropdown.style.right = 'auto';
          dropdown.style.left = '0';
        }
      }
    }
  };
  const hasOpenMenu = () => menus.some((menu) => menu.classList.contains('op'));
  for (const menu of menus) {
    (menu.firstElementChild as HTMLElement).onclick = (click) => {
      openMenu(menu);
      if (click.detail > 0) {
        (click.currentTarget as HTMLElement).blur();
      }
    };
    (menu.lastElementChild as HTMLElement).addEventListener('click', (click) => {
      const button = (click.target as Element).closest('button');
      if (button) {
        if (click.detail > 0) {
          button.blur();
        }
        setTimeout(() => {
          openMenu();
          doc.querySelector('#top')!.classList.remove('m');
        }, 0);
      }
    });
  }
  addEventListener(
    'pointerdown',
    (pointer) => {
      if (hasOpenMenu() && !(pointer.target as Element).closest?.('.mn')) {
        openMenu();
      }
    },
    true,
  );
  return {
    open: togglePanel,
    sync: syncPanel,
    menu: openMenu,
    own: (keyEvent: KeyboardEvent) => !!(keyEvent.target as Element).closest?.('#gp,.mn') && /^(Arrow|Home|End|Page|Space|Enter|Tab)/.test(keyEvent.code),
    handleEscape: () => {
      if (hasOpenMenu()) {
        openMenu();
        return true;
      }
      if (isOpen) {
        togglePanel(false);
        return true;
      }
      return false;
    },
    get on() {
      return isOpen;
    },
    caps: (captions: [id: string, label: string, isActive: Flag][]) => {
      const isNarrow = innerWidth < 1500;
      for (const [id, label, isActive] of captions) {
        const button = doc.querySelector('#' + id + ' .mb');
        if (button) {
          const caption =
            (isNarrow &&
              ({
                'Зимний вечер': 'Зима',
                'Зимний день': 'Мороз',
                'Северное сияние': 'Сияние',
              } as Record<string, string>)[label]) ||
            label;
          const captionNode = button.firstElementChild!;
          if (captionNode.textContent != caption) {
            captionNode.textContent = caption;
          }
          button.classList.toggle('on', !!isActive);
        }
      }
    },
  };
}
