import type { Server } from 'node:http';
import type { createHub } from './rooms.js';
export function attachRace(app: Server,hub?:ReturnType<typeof createHub>):void;
