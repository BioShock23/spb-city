import { find } from './layout.ts';
import type { Panel } from './panel.ts';

const CHOICE_TIME = 160;
const UNLOCK_PAUSE = 60;

export const listenPointer = ({ open, close, lock }: Panel, more: HTMLElement) => {
  const resume = () => close({ resume: true });

  find('#go').addEventListener('click', lock);
  more.addEventListener('click', open);
  find('#mm').addEventListener('click', (event) => (event.target as Element).closest('button') && resume());
  find('#mv').addEventListener('click', (event) => (event.target as Element).closest('.mp button') && resume());
  find('#ma').addEventListener('click', (event) => (event.target as Element).closest('button') && close());
  find('#bq').addEventListener('click', () => close());
  find('#res').addEventListener('pointerdown', (event) => (event.target as Element).closest('button') && setTimeout(resume, CHOICE_TIME));

  document.addEventListener('pointerlockchange', () => (document.pointerLockElement ? close() : setTimeout(open, UNLOCK_PAUSE)));
  addEventListener('pointerdown', (event) => !(event.target as Element).closest?.('#menu') && close(), true);
};
