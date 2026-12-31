// D1 and HTTP only. Rules and track validation stay in server/race-core.
// The Worker must receive a compiled module binding, never dynamic JS code.
import engine from './race.wasm';
import { openRoads } from '../road-index.ts';
import { CAPACITY, createRoom, installRaceCore, type Member, type RoomSave } from '../round.ts';
import type { Catalog, Goal, Start } from '../course.ts';
import type { RaceEvent } from '../../src/race/messages.ts';

/** Put in front of the bundle by scripts/build-race-site.ts. */
declare const home: string, goals: Goal[], compressedRoads: string;

/** The part of the Cloudflare D1 and Worker API used here. */
interface Statement {
  bind(...values: unknown[]): Statement;
  first(): Promise<{ revision: number; payload: string } | null | undefined>;
  run(): Promise<{ meta: { changes: number } }>;
}
interface Database { prepare(query: string): Statement }
interface Env { DB: Database; ASSETS?: { fetch(request: Request): Promise<Response> } }
interface Context { waitUntil(task: Promise<unknown>): void }

interface Ticket extends Member { key: string; seen: number; slot?: null; loaded?: boolean; ready?: boolean; done?: boolean }
interface Saved { room?: RoomSave; tickets?: Ticket[]; serial?: number }
type Reply = { now: number; id?: number } & { [E in RaceEvent as E['type']]?: E };

installRaceCore(engine);
const starts = goals.filter((p): p is Start => !!p.grid);
let catalog: Catalog | undefined;
let loading: Promise<Catalog> | undefined;
const reply = (value: object, status = 200) => Response.json(value, {
  status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
});
const reject = (status: number) => reply({ok:false}, status);
const lastSeen = 20000;

async function prepareRoads(): Promise<Catalog> {
  if (catalog) return catalog;
  const binary = atob(compressedRoads);
  const bytes = new Uint8Array(binary.length);
  for (let i=0;i<bytes.length;i++) bytes[i] = binary.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return catalog = { goals, starts, roads: openRoads(await new Response(stream).arrayBuffer()) };
}

// A short-lived anonymous ticket belongs to one tab and one room. It is
// never returned in the roster. A revision check orders concurrent finishes.
async function exchange(catalog: Catalog, db: Database, code: string, key: string, action: { type: string }, ctx: Context) {
  // Do not reinterpret v6 snapshots or disturb a race in the old deployment.
  const roomKey = 'rust1:' + code;
  const joining = action.type === 'join';
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await db.prepare('SELECT revision, payload FROM race_rooms WHERE code = ?').bind(roomKey).first();
    const now = Date.now();
    const saved: Saved = row ? JSON.parse(row.payload) : {};
    const lobby = createRoom<Ticket>(code, catalog, Math.random, saved.room);
    const result: Reply = {now};
    const collect = (message: RaceEvent) => { Object.assign(result, { [message.type]: message }); };
    let me: Ticket | null | undefined;
    for (const p of saved.tickets ?? []) {
      if (p.key === key) me = p;
      p.send = message => {
        if (p.key === key) collect(message);
      };
      lobby.members.add(p);
    }
    for (const p of [...lobby.members]) {
      if (now - p.seen <= lastSeen) continue;
      lobby.leave(p, now);
      if (me === p) me = null;
    }
    let serial = saved.serial ?? 0;
    if (!me) {
      if (!joining) return reject(410);
      if (lobby.members.size >= CAPACITY) return reject(409);
      const id = ++serial;
      me = { id, key, seen: now, slot: null, name: 'Пилот ' + id, loaded: false, ready: false, done: false,
        send: collect };
      lobby.join(me, now);
    }
    result.id = me.id;
    me.seen = now;
    if (action.type === 'leave') lobby.leave(me, now);
    else {
      lobby.receive(me, action, now);
      lobby.tell(now);
      if (result.state) delete (result.state as Partial<typeof result.state>).now;
    }
    const tickets = [...lobby.members].map(({id, key, seen})=>({id,key,seen}));
    const data = JSON.stringify({ room:lobby.snapshot(), tickets, serial });
    const mutation = !row
      ? db.prepare('INSERT OR IGNORE INTO race_rooms (code,revision,touched,payload) VALUES (?,1,?,?)').bind(roomKey,now,data)
      : !lobby.members.size
        ? db.prepare('DELETE FROM race_rooms WHERE code=? AND revision=?').bind(roomKey,row.revision)
        : db.prepare('UPDATE race_rooms SET revision=revision+1,touched=?,payload=? WHERE code=? AND revision=?').bind(now,data,roomKey,row.revision);
    const applied = await mutation.run();
    if (applied.meta.changes === 1) {
      if (joining) ctx.waitUntil(db.prepare("DELETE FROM race_rooms WHERE code LIKE 'rust1:%' AND touched < ?").bind(now-3600000).run());
      return reply(result);
    }
  }
  return reject(503);
}

export default {
  async fetch(request: Request, env: Env, ctx: Context) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/race') {
      if (url.pathname === '/' || url.pathname === '/index.html') {
        return new Response(home, { headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'} });
      }
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found',{status:404});
    }
    if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json')) return reject(405);
    if (request.headers.get('sec-fetch-site') === 'cross-site') return reject(403);
    if (Number(request.headers.get('content-length')) > 2048) return reject(413);
    const text = await request.text();
    if (text.length > 2048) return reject(413);
    let parsed;
    try { parsed = JSON.parse(text); } catch { return reject(400); }
    const { code, token, action } = parsed ?? {};
    if (typeof code !== 'string' || !/^[A-Z0-9]{3,8}$/.test(code) || code === 'SOLO' ||
        typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token) ||
        !['join','leave','poll','ready','move','loaded'].includes(action?.type)) return reject(400);
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
    const key = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2,'0')).join('');
    const ready = await (loading ??= prepareRoads().catch((error: unknown)=>{loading = undefined; throw error;}));
    return exchange(ready,env.DB,code,key,action,ctx);
  }
};
