import { createMeter } from '../../ui/meter.ts';
import { createMapPlace } from '../../shared/map-place.ts';
import { switchClass } from '../../shared/write.ts';
import type { Viewer } from '../../shared/map-place.ts';
import type { Point } from '../../shared/point.ts';

const COLOR = '#5fd9e6';
const LOW = 0.2;
const SCOOTER = 'M7.500 3h4.200l.5 1.800 2.900 11.300a3.200 3.200 0 1 1-1.900.6l-.2-.7H8.200a3.200 3.200 0 1 1 0-2h4.500L10.300 5H7.500zM5.200 16.200a1.300 1.300 0 1 0 0 .100zM17 18.200a1.300 1.300 0 1 0 0 .100z';
const STYLE = `#charge{display:none}#charge.on{display:flex}#charge.low{color:#ff6a4d}#charge .lost{display:none}
#scooter{position:fixed;z-index:2;left:50%;top:70%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-radius:12px;background:rgba(14,16,19,.72);color:#fff;font:600 16px/1.2 system-ui,sans-serif;white-space:nowrap}
#scooter kbd{padding:4px 9px;border-radius:7px;background:${COLOR};color:#14171a;font:700 14px/1.2 system-ui,sans-serif}#scooter i{font-style:normal;color:${COLOR};font-variant-numeric:tabular-nums}
#scooter.empty{pointer-events:none;color:#c9ccd1}#scooter.empty :is(kbd,i){display:none}
@media(pointer:coarse){#charge.on{display:inline-flex}body:has(#charge.on) #breath{display:none}#scooter{top:50%;background:${COLOR};color:#14171a}#scooter i{color:inherit}#scooter kbd{display:none}#scooter.empty{background:rgba(14,16,19,.72)}}
#scooter[hidden],:is(.bare,.mapon,.menu,.dead,.out) :is(#scooter,#charge){display:none}`;

/** силуэт на миникарте, вид сбоку */
const FRAME = [[-11, -11], [-5, -11], [1, 6], [-9, 6]];
const WHEELS = [[-10, 7], [4, 7]];

/** что предложить: встать, сойти или ничего */
export type Offer = { kind: 'mount'; charge: number } | { kind: 'leave' } | { kind: 'empty' } | null;

const TEXT = { mount: 'Самокат', leave: 'Сойти', empty: 'Самокат разряжен' };

/** Полоса заряда, подсказка у самоката и силуэты на миникарте. */
export const createScooterScreen = (press: () => void) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const meter = createMeter({ id: 'charge', label: 'Заряд самоката', icon: SCOOTER, color: COLOR });
  (document.getElementById('breath') ?? document.getElementById('hp'))?.after(meter.element);
  const prompt = Object.assign(document.createElement('button'), { id: 'scooter', hidden: true, innerHTML: '<kbd>F</kbd><span></span><i></i>' });
  const [, title, charge] = prompt.children;
  document.body.append(prompt);
  prompt.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    press();
  });
  let shown = '';

  return {
    /** left: доля заряда под игроком или null, если он не едет. */
    showCharge(left: number | null) {
      meter.show(left ?? 0, left !== null);
      switchClass(meter.element, 'low', left !== null && left < LOW);
    },
    showOffer(offer: Offer) {
      const key = offer ? `${offer.kind}${offer.kind === 'mount' ? Math.round(offer.charge * 100) : ''}` : '';
      if (key === shown) return;
      shown = key;
      prompt.hidden = !offer;
      if (!offer) return;
      prompt.classList.toggle('empty', offer.kind === 'empty');
      title.textContent = TEXT[offer.kind];
      charge.textContent = offer.kind === 'mount' ? `${Math.round(offer.charge * 100)}%` : '';
    },
    drawMap(canvas: CanvasRenderingContext2D, player: Viewer, spots: Point[], scale: number, edge: number) {
      const place = createMapPlace(player, scale, edge);
      Object.assign(canvas, { lineCap: 'round', lineJoin: 'round' });
      for (const spot of spots) {
        const [x, y] = place(spot);
        canvas.beginPath();
        FRAME.forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](x + right, y + down));
        for (const [right, down] of WHEELS) {
          canvas.moveTo(x + right + 2, y + down);
          canvas.arc(x + right, y + down, 2, 0, Math.PI * 2);
        }
        for (const [strokeStyle, lineWidth] of [['#14171a', 8], [COLOR, 4]] as const) {
          Object.assign(canvas, { strokeStyle, lineWidth });
          canvas.stroke();
        }
      }
    },
  };
};
