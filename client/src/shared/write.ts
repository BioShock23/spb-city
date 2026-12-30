/** Запись того же самого значения для браузера тоже изменение: он заново считает стили всей страницы. Поэтому каждый кадр пишем только новое. */
export const write = <Target extends object, Key extends keyof Target>(target: Target, key: Key, value: Target[Key]) => {
  if (target[key] !== value) target[key] = value;
};

export const switchClass = ({ classList }: Element, name: string, on: boolean) => {
  if (classList.contains(name) !== on) classList.toggle(name, on);
};
