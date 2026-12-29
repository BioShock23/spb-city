// Создано из server/src/protocol.rs командой cargo run --bin protocol, руками не править.
import { angle, bool, choice, createDecoder, createEncoder, f32, f64, list, record, text, u16, u8 } from './wire.js';

export const VERSION = 3;

const Hello = record({ version: u16, name: text });
const Mode = choice(['walk', 'car', 'boat', 'skate', 'tram', 'fly', 'wing', 'sub']);
const Weapon = choice(['empty', 'rifle', 'pistol', 'shotgun']);
const Motion = record({ at: f64, mode: Mode, weapon: Weapon, x: f32, y: f32, height: f32, yaw: angle, pitch: angle, vx: f32, vy: f32, spin: f32 });
const Ping = record({ stamp: f64 });
const Ray = record({ x: f32, y: f32, height: f32, target: u16 });
const Shot = record({ weapon: Weapon, rays: list(Ray) });
const Harm = record({ left: u8 });
const Daytime = choice(['dawn', 'day', 'dusk', 'autumn', 'white', 'night', 'winter', 'frost']);
const Weather = choice(['clear', 'cloud', 'rain', 'storm', 'fog', 'snow', 'aurora']);
const Scene = record({ daytime: Daytime, weather: Weather, flooded: bool, raised: bool });
const Change = record({ scene: Scene, salute: bool });
const Person = record({ id: u16, name: text });
const City = record({ by: u16, scene: Scene, salute: f64 });
const Welcome = record({ id: u16, time: f64, tick: u16, people: list(Person), city: list(City) });
const Left = record({ id: u16 });
const Neighbor = record({ id: u16, health: u8, motion: Motion });
const Snapshot = record({ time: f64, neighbors: list(Neighbor) });
const Dot = record({ id: u16, mode: Mode, x: f32, y: f32 });
const Overview = record({ dots: list(Dot) });
const Pong = record({ stamp: f64, time: f64 });
const Reason = choice(['version', 'full']);
const Refused = record({ reason: Reason });
const Fired = record({ id: u16, weapon: Weapon, rays: list(Ray) });
const Struck = record({ by: u16, left: u8 });
const Died = record({ id: u16, by: u16, weapon: Weapon });

const CLIENT = {
  hello: [1, Hello],
  move: [2, Motion],
  ping: [3, Ping],
  shoot: [4, Shot],
  harm: [5, Harm],
  change: [6, Change],
};
const SERVER = {
  welcome: [1, Welcome],
  joined: [2, Person],
  left: [3, Left],
  snapshot: [4, Snapshot],
  overview: [5, Overview],
  pong: [6, Pong],
  refused: [7, Refused],
  fired: [8, Fired],
  struck: [9, Struck],
  died: [10, Died],
  city: [11, City],
};

export const encode = createEncoder(CLIENT);
export const decode = createDecoder(SERVER);
