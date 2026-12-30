export const press = (button: HTMLElement, action: (event: PointerEvent) => void) => button.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  action(event);
});
