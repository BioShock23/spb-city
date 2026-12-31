import '../scripts/race-wasm.mjs';
import { WebSocketServer } from 'ws';
import { createHub } from './rooms.js';
import { loadCourses } from './course.js';

// Development WebSocket adapter. Rust also serves /race natively next to /play.
// Local preview and solo mode use the very same Rust room compiled to Wasm.
export function attachRace(app, existing) {
  const server = new WebSocketServer({noServer:true, maxPayload:1024, perMessageDeflate:false});
  let hub = existing, timer;
  app.on('upgrade', (req, socket, head) => {
    if (req.url !== '/race' || (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) {
      socket.destroy();
      return;
    }
    server.handleUpgrade(req,socket,head,client => {
      hub ??= createHub(loadCourses());
      hub.connect(client);
      if (!existing) timer ??= setInterval(() => hub.step(),25);
      client.once('close', () => {
        if (!server.clients.size) {
          clearInterval(timer);
          timer = undefined;
        }
      });
    });
  });
  app.once('close', () => clearInterval(timer));
}
