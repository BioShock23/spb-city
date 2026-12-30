import { write } from '../shared/write.ts';
import type { createReport } from './report.ts';

const STYLE = `#speedtest{position:fixed;z-index:5;left:50%;top:24px;transform:translateX(-50%);box-sizing:border-box;max-width:calc(100vw - 32px);padding:12px 18px;border-radius:12px;background:rgba(14,16,19,.8);color:#fff;font:600 16px/1.35 system-ui,sans-serif}
#speedtest.done{top:50%;transform:translate(-50%,-50%);width:560px;max-height:calc(100vh - 32px);overflow:auto;padding:24px;background:#14171a}
#speedtest h2{margin:0 0 4px;font-size:26px}#speedtest p{margin:0 0 14px;font-weight:400;opacity:.8}
#speedtest ul{margin:0 0 18px;padding:0;list-style:none;font-weight:400;font-size:14px;line-height:1.6;user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}
#speedtest button{height:44px;padding:0 20px;border:0;border-radius:10px;background:#ffce54;color:#14171a;font:700 16px/1 system-ui,sans-serif;cursor:pointer}`;

const create = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text });

/** Строка с обратным отсчётом, а в конце карточка с результатом. */
export const createScreen = () => {
  const root = Object.assign(document.createElement('div'), { id: 'speedtest' });
  document.head.append(create('style', STYLE));
  document.body.append(root);

  return {
    say: (text: string) => write(root, 'textContent', text),
    finish({ verdict, lines, text }: ReturnType<typeof createReport>) {
      const copy = create('button', 'Скопировать');
      const list = document.createElement('ul');
      list.append(...lines.map((line) => create('li', line)));
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = 'Скопировано';
        } catch {
          getSelection()?.selectAllChildren(list);
          copy.textContent = 'Выделено, скопируй сам';
        }
      });
      root.classList.add('done');
      root.replaceChildren(create('h2', verdict), create('p', 'Скопируй и пришли тому, кто дал ссылку'), list, copy);
    },
  };
};
