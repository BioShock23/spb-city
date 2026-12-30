import { createMeter } from '../../ui/meter.ts';
import { SCREENS } from '../../ui/screens.ts';
import { switchClass } from '../../shared/write.ts';
import type { Stamina } from './stamina.ts';

const FULL = 0.995;
const BOLT = 'M13.500 2 4.500 13.500h6L9 22l10-12.500h-6.500z';
const STYLE = `#breath .lost{display:none}#breath.tired{color:#a9adb3}
body:is(${SCREENS},.bare,.dead,.out) #breath{display:none}`;

/** Полоса сил под здоровьем. В бою видна всегда, в городе пока силы не полны. */
export const createStaminaBar = ({ battle = false } = {}) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const { element, show } = createMeter({ id: 'breath', label: 'Силы', icon: BOLT, color: '#ffce54' });
  const health = document.getElementById('hp');
  if (health) health.after(element);
  else document.getElementById('pl')?.prepend(element);

  return {
    show({ left, tired }: Pick<Stamina, 'left' | 'tired'>, visible: boolean) {
      show(left, visible && (battle || left < FULL));
      switchClass(element, 'tired', tired);
    },
  };
};
