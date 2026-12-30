const KEY = 'nickname';
const LONGEST = 20;

const recall = () => {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
};

const remember = (name: string) => {
  try {
    localStorage.setItem(KEY, name);
  } catch {}
};

/** Запоминает ник из поля: он пригодится и без нажатия «Играть». */
export const rememberNickname = () => {
  const input = document.getElementById('nick') as HTMLInputElement | null;
  if (input) remember(input.value.trim());
};

/** Поле для ника на стартовом экране. */
export const askNickname = () => {
  const input = Object.assign(document.createElement('input'), {
    id: 'nick', type: 'text', placeholder: 'Твой ник', maxLength: LONGEST, autocomplete: 'off' as const, spellcheck: false, value: recall(),
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter' && !event.isComposing) document.getElementById('go')!.click();
  });
  input.addEventListener('keyup', (event) => event.stopPropagation());
  document.getElementById('gos')!.before(input);
  return () => {
    const name = input.value.trim();
    remember(name);
    return name;
  };
};
