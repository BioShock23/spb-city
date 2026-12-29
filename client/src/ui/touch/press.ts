// @ts-nocheck
export const press = (button, action) => button.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  action(event);
});
