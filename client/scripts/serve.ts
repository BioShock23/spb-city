import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 5188);
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.bin': 'application/octet-stream', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

createServer((request, response) => {
  const { pathname } = new URL(request.url!, 'http://localhost');
  const name = normalize(pathname === '/' ? '/index.html' : pathname);
  const path = join(dist, name);
  const file = statSync(path, { throwIfNoEntry: false });
  if (!file?.isFile()) return response.writeHead(404).end();
  response.writeHead(200, {
    'Content-Type': types[extname(name)] ?? 'application/octet-stream',
    'Content-Length': file.size,
    'Cache-Control': 'no-store',
  });
  createReadStream(path).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
