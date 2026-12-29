type Output = ReturnType<typeof createOutput>;
type Input = ReturnType<typeof createInput>;

/** Как писать и читать одно значение. */
export interface Codec<Value> {
  write(out: Output, value: Value): void;
  read(input: Input): Value;
}

/** Тип значения, которое пишет и читает кодек. */
export type ValueOf<Kind> = Kind extends Codec<infer Value> ? Value : never;

type Fields = Record<string, Codec<any>>;
type ValuesOf<Shape extends Fields> = { -readonly [Name in keyof Shape]: ValueOf<Shape[Name]> };

type Messages = Record<string, readonly [code: number, body: Codec<any>]>;
/** Все сообщения таблицы: по type видно, какие поля внутри. */
export type MessageOf<Table extends Messages> = { [Name in keyof Table]: { type: Name } & ValueOf<Table[Name][1]> }[keyof Table];
type Encoder<Table extends Messages> = { [Name in keyof Table]: (value: ValueOf<Table[Name][1]>) => Uint8Array<ArrayBuffer> };

const TURN = 2 * Math.PI;
const STEPS = 65536;
const TEXT_LIMIT = 255;

const number = (kind: 'Uint8' | 'Uint16' | 'Float32' | 'Float64', size: number): Codec<number> => ({
  write: (out, value) => out.put(size, (view, at) => view[`set${kind}`](at, value, true)),
  read: (input) => input.take(size, (view, at) => view[`get${kind}`](at, true)),
});

export const u8 = number('Uint8', 1);
export const u16 = number('Uint16', 2);
export const f32 = number('Float32', 4);
export const f64 = number('Float64', 8);

export const bool: Codec<boolean> = {
  write: (out, value) => u8.write(out, value ? 1 : 0),
  read: (input) => u8.read(input) === 1,
};

export const angle: Codec<number> = {
  write: (out, value) => u16.write(out, Math.round((value / TURN) * STEPS) & (STEPS - 1)),
  read(input) {
    const value = (u16.read(input) / STEPS) * TURN;
    return value > Math.PI ? value - TURN : value;
  },
};

const encodeText = (text: string) => {
  const bytes = new Uint8Array(TEXT_LIMIT);
  return bytes.subarray(0, new TextEncoder().encodeInto(text, bytes).written);
};

export const text: Codec<string> = {
  write(out, value) {
    const bytes = encodeText(value);
    u8.write(out, bytes.length);
    for (const byte of bytes) u8.write(out, byte);
  },
  read(input) {
    const length = u8.read(input);
    return input.take(length, ({ buffer, byteOffset }, at) => new TextDecoder().decode(new Uint8Array(buffer, byteOffset + at, length)));
  },
};

export const list = <Item>(item: Codec<Item>): Codec<readonly Item[]> => ({
  write(out, values) {
    u16.write(out, values.length);
    for (const value of values) item.write(out, value);
  },
  read: (input) => Array.from({ length: u16.read(input) }, () => item.read(input)),
});

export const choice = <const Option extends string>(options: readonly Option[]): Codec<Option> => ({
  write(out, value) {
    const index = options.indexOf(value);
    if (index < 0) throw new RangeError(`Нет такого варианта: ${value}`);
    u8.write(out, index);
  },
  read(input) {
    const index = u8.read(input);
    if (index >= options.length) throw new RangeError(`Нет варианта ${index}`);
    return options[index];
  },
});

export const record = <Shape extends Fields>(fields: Shape): Codec<ValuesOf<Shape>> => {
  const entries = Object.entries(fields);
  return {
    write: (out, value) => entries.forEach(([name, field]) => field.write(out, value[name])),
    read: (input) => Object.fromEntries(entries.map(([name, field]) => [name, field.read(input)])) as ValuesOf<Shape>,
  };
};

const createOutput = () => {
  let view = new DataView(new ArrayBuffer(64));
  let length = 0;
  return {
    put(size: number, write: (view: DataView, at: number) => void) {
      if (length + size > view.byteLength) {
        const larger = new Uint8Array(view.byteLength * 2);
        larger.set(new Uint8Array(view.buffer));
        view = new DataView(larger.buffer);
      }
      write(view, length);
      length += size;
    },
    bytes: () => new Uint8Array(view.buffer, 0, length),
  };
};

const createInput = (buffer: ArrayBuffer) => {
  const view = new DataView(buffer);
  let at = 0;
  return {
    take<Value>(size: number, read: (view: DataView, at: number) => Value) {
      const value = read(view, at);
      at += size;
      return value;
    },
  };
};

export const createEncoder = <Table extends Messages>(messages: Table) =>
  Object.fromEntries(
    Object.entries(messages).map(([name, [code, body]]) => [name, (value: unknown) => {
      const out = createOutput();
      u8.write(out, code);
      body.write(out, value);
      return out.bytes();
    }]),
  ) as Encoder<Table>;

export const createDecoder = <Table extends Messages>(messages: Table) => {
  const byCode = new Map(Object.entries(messages).map(([type, [code, body]]) => [code, { type, body }]));
  return (buffer: ArrayBuffer) => {
    const input = createInput(buffer);
    const code = u8.read(input);
    const message = byCode.get(code);
    if (!message) throw new RangeError(`Незнакомое сообщение ${code}`);
    return { type: message.type, ...message.body.read(input) } as MessageOf<Table>;
  };
};
