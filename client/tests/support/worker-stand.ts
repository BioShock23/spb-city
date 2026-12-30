import { runInNewContext } from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

import { bundleWorker } from '../../scripts/bundle.ts';

const root = new URL('../../', import.meta.url);

/** ответ воркера, поля у каждого вида свои */
type WorkerAnswer = Record<string, unknown>;

/** глобальная область воркера; onmessage ставит он сам */
interface WorkerScope extends Record<string, unknown> {
  onmessage?: (event: { data: unknown }) => void;
}

/** Холст без рисования: запоминает команды, вместо пикселей отдаёт их предсказуемую смесь. */
class FakeCanvas {
  declare width: number;
  declare height: number;

  constructor(width: number, height: number) {
    Object.assign(this, { width, height });
  }

  getContext() {
    let mix = 1;
    const target: Record<string | symbol, unknown> = { canvas: this };
    const note = (name: string, args: unknown[]) => {
      for (const letter of `${name}${args.map((value) => (typeof value === 'number' ? value.toFixed(2) : typeof value)).join()}`)
        mix = Math.imul(mix ^ letter.charCodeAt(0), 16777619);
    };
    return new Proxy(target, {
      get: (_, name) => {
        if (name in target) return target[name];
        if (name === 'getImageData')
          return (x: number, y: number, width: number, height: number) => {
            const data = new Uint8ClampedArray(width * height * 4);
            for (let i = 0; i < data.length; i++) data[i] = (mix >>> i % 24) & 255;
            return { data, width, height };
          };
        if (name === 'measureText') return (text: string) => ({ width: text.length * 10 });
        return (...args: unknown[]) => {
          note(String(name), args);
          return { addColorStop() {} };
        };
      },
      set: (_, name, value) => {
        note(String(name), [value]);
        target[name] = value;
        return true;
      },
    });
  }
}

const digest = (value: unknown) => {
  const hash = createHash('md5');
  const walk = (item: unknown) => {
    if (ArrayBuffer.isView(item)) {
      hash.update(`${item.constructor.name}${(item as Uint8Array).length}`).update(new Uint8Array(item.buffer, item.byteOffset, item.byteLength));
    } else if (item && typeof item === 'object') {
      for (const key of Object.keys(item).sort()) {
        hash.update(key);
        walk((item as Record<string, unknown>)[key]);
      }
    } else hash.update(String(item));
  };
  walk(value);
  return hash.digest('hex').slice(0, 12);
};

/** Настоящий воркер движка в отдельной области видимости: сообщения туда, отпечатки ответов обратно. */
export const createWorkerStand = async ({ city = false } = {}) => {
  const code = (await bundleWorker(root, city)).toString('utf8');
  const answers: WorkerAnswer[] = [];
  const errors: unknown[] = [];
  const scope: WorkerScope = {
    Blob, DecompressionStream, OffscreenCanvas: FakeCanvas, Response, TextDecoder, atob, btoa, clearTimeout, console, performance, queueMicrotask, setTimeout, structuredClone,
    postMessage: (message: WorkerAnswer) => (message.error ? errors.push(message.error) : answers.push(message)),
  };
  scope.self = scope;
  scope.globalThis = scope;
  runInNewContext(code, scope);
  const send = (message: unknown) => scope.onmessage!({ data: message });
  const settle = async (isDone: (answers: WorkerAnswer[]) => boolean) => {
    while (!isDone(answers) && !errors.length) await new Promise((next) => setTimeout(next, 5));
    if (errors.length) throw new Error(errors.join('; '));
    return answers.splice(0).map((answer) => Object.fromEntries(Object.entries(answer).map(([key, value]) => [key, digest(value)])));
  };
  return { send, settle };
};

export const readCity = () => new Uint8Array(readFileSync(new URL('data/city.bin', root))).buffer;
