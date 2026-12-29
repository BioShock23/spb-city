// @ts-nocheck
/** чтение бинарного пакета: заголовок, потоки чисел переменной длины, колонки и списки строк */
export const openPack = (bytes) => {
  const view = new DataView(bytes.buffer);
  const headerLength = view.getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + headerLength)));
  const bodyStart = 4 + headerLength;
  const openStream = (key: number) => {
    const [offset, byteLength, count] = header.s[key];
    let cursor = bodyStart + offset;
    const reader = {
      valueCount: count,
      readUnsigned() {
        let byte = bytes[cursor++];
        if (byte < 128) {
          return byte;
        }
        let result = byte & 127;
        byte = bytes[cursor++];
        result |= (byte & 127) << 7;
        if (byte < 128 || ((byte = bytes[cursor++]), (result |= (byte & 127) << 14), byte < 128)) {
          return result;
        }
        let scale = 2097152;
        do {
          byte = bytes[cursor++];
          result += (byte & 127) * scale;
          scale *= 128;
        } while (byte > 127);
        return result;
      },
      readSigned() {
        const encoded = reader.readUnsigned();
        return encoded & 1 ? -(encoded + 1) / 2 : encoded / 2;
      },
    };
    return reader;
  };
  const readColumn = (key: number, ArrayType) => {
    const stream = openStream(key);
    const column = new ArrayType(stream.valueCount);
    for (let i = 0; i < stream.valueCount; i++) {
      column[i] = stream.readUnsigned();
    }
    return column;
  };
  const readLines = (key: number) => {
    const [offset, byteLength] = header.s[key];
    return new TextDecoder().decode(bytes.subarray(bodyStart + offset, bodyStart + offset + byteLength)).split(`
`);
  };
  return { header, openStream, readColumn, readLines };
};
