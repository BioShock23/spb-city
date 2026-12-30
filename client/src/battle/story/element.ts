/** содержимое элемента: всё пустое пропускается */
export type Child = Node | string | false | null | undefined;

interface ButtonSpec {
  label: string;
  key?: string;
  main?: boolean;
  press: () => unknown;
}


/** Элемент страницы: свойства, затем содержимое. Имена игроков попадают на страницу только как текст. */
export const h = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, props: object = {}, ...children: Child[]): HTMLElementTagNameMap[Tag] => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.filter((child) => child !== null && child !== undefined && child !== false) as (Node | string)[]);
  return element;
};

export const drawing = (className: string, svg: string) => h('i', { className, innerHTML: svg });

/** Кнопка с клавишей: на телефоне клавишу прячет стиль. */
export const button = ({ label, key, main, press }: ButtonSpec) => {
  const element = h('button', { className: main ? 'main' : '' }, h('span', {}, label), key && h('kbd', {}, key));
  element.addEventListener('click', () => {
    element.blur();
    press();
  });
  return element;
};

/** Место на странице, которое перерисовывается, только когда поменялись данные: иначе нажатие на кнопку терялось бы. */
export const createSlot = <Model>(id: string, draw: (model: Model) => Child[]) => {
  const root = h('div', { id, hidden: true });
  document.body.append(root);
  let shown = 'null';
  return {
    root,
    show(model: Model | null) {
      const next = JSON.stringify(model ?? null);
      if (next === shown) return;
      shown = next;
      root.hidden = !model;
      root.replaceChildren(...(model ? draw(model).filter(Boolean) as (Node | string)[] : []));
    },
  };
};
