// Создано из server/src/protocol.rs командой cargo run --bin protocol, руками не править.
import { angle, choice, createDecoder, createEncoder, f32, f64, list, record, text, u16, u8 } from './wire.js';

export const VERSION = 1;

const Hello = record({ version: u16, name: text });
const Mode = choice(['walk', 'car', 'boat', 'skate', 'tram', 'fly', 'wing', 'sub']);
const Motion = record({ at: f64, mode: Mode, look: u8, x: f32, y: f32, height: f32, yaw: angle, pitch: angle, roll: angle, steer: angle, vx: f32, vy: f32, spin: f32 });
const Ping = record({ stamp: f64 });
const Person = record({ id: u16, name: text });
const Welcome = record({ id: u16, time: f64, tick: u16, people: list(Person) });
const Left = record({ id: u16 });
const Neighbor = record({ id: u16, motion: Motion });
const Snapshot = record({ time: f64, neighbors: list(Neighbor) });
const Dot = record({ id: u16, mode: Mode, x: f32, y: f32 });
const Overview = record({ dots: list(Dot) });
const Pong = record({ stamp: f64, time: f64 });
const Reason = choice(['version', 'full']);
const Refused = record({ reason: Reason });

const CLIENT = {
  hello: [1, Hello],
  move: [2, Motion],
  ping: [3, Ping],
};
const SERVER = {
  welcome: [1, Welcome],
  joined: [2, Person],
  left: [3, Left],
  snapshot: [4, Snapshot],
  overview: [5, Overview],
  pong: [6, Pong],
  refused: [7, Refused],
};

export const encode = createEncoder(CLIENT);
export const decode = createDecoder(SERVER);
