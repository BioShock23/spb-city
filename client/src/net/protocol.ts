// Создано из server/src/protocol.rs командой cargo run --bin protocol, руками не править.
import { angle, bool, choice, createDecoder, createEncoder, f32, f64, list, record, text, u16, u8 } from './wire.ts';
import type { MessageOf, ValueOf } from './wire.ts';

export const VERSION = 19;

const Game = choice(['city', 'battle']);
export type Game = ValueOf<typeof Game>;
const Hello = record({ version: u16, name: text, game: Game });
export type Hello = ValueOf<typeof Hello>;
const Mode = choice(['walk', 'car', 'boat', 'tram', 'fly', 'sub', 'plane', 'glide', 'fall']);
export type Mode = ValueOf<typeof Mode>;
const Stance = choice(['stand', 'crouch', 'slide', 'ride']);
export type Stance = ValueOf<typeof Stance>;
const Weapon = choice(['empty', 'rifle', 'pistol', 'shotgun', 'beretta', 'mp9', 'apc9', 'scar', 'aa12', 'mrad', 'barrett']);
export type Weapon = ValueOf<typeof Weapon>;
const Motion = record({ at: f64, mode: Mode, stance: Stance, weapon: Weapon, x: f32, y: f32, height: f32, yaw: angle, pitch: angle, vx: f32, vy: f32, spin: f32 });
export type Motion = ValueOf<typeof Motion>;
const Ping = record({ stamp: f64 });
export type Ping = ValueOf<typeof Ping>;
const Ray = record({ x: f32, y: f32, height: f32, target: u16, officer: u8 });
export type Ray = ValueOf<typeof Ray>;
const Shot = record({ weapon: Weapon, quiet: bool, rays: list(Ray) });
export type Shot = ValueOf<typeof Shot>;
const Harm = record({ left: u8 });
export type Harm = ValueOf<typeof Harm>;
const Daytime = choice(['dawn', 'day', 'dusk', 'autumn', 'white', 'night', 'winter', 'frost']);
export type Daytime = ValueOf<typeof Daytime>;
const Weather = choice(['clear', 'cloud', 'rain', 'storm', 'fog', 'snow', 'aurora']);
export type Weather = ValueOf<typeof Weather>;
const Scene = record({ daytime: Daytime, weather: Weather, flooded: bool, raised: bool });
export type Scene = ValueOf<typeof Scene>;
const Change = record({ scene: Scene, salute: bool });
export type Change = ValueOf<typeof Change>;
const Officer = record({ number: u8, health: u8, motion: Motion });
export type Officer = ValueOf<typeof Officer>;
const Force = record({ officers: list(Officer) });
export type Force = ValueOf<typeof Force>;
const Reply = record({ number: u8, ray: Ray });
export type Reply = ValueOf<typeof Reply>;
const Wanted = record({ stars: u8 });
export type Wanted = ValueOf<typeof Wanted>;
const Ram = record({ car: u8, target: u16, officer: u8, x: f32, y: f32, spin: f32 });
export type Ram = ValueOf<typeof Ram>;
const Take = record({ column: u16, row: u16 });
export type Take = ValueOf<typeof Take>;
const Ready = record({ ready: bool });
export type Ready = ValueOf<typeof Ready>;
const Board = record({ number: u8 });
export type Board = ValueOf<typeof Board>;
const Park = record({ x: f32, y: f32, height: f32, yaw: angle });
export type Park = ValueOf<typeof Park>;
const Heal = record({ amount: u8 });
export type Heal = ValueOf<typeof Heal>;
const Module = choice(['dot', 'holographic', 'magnifier', 'scope', 'suppressor', 'compensator', 'vertical', 'angled', 'pointer', 'standard', 'long']);
export type Module = ValueOf<typeof Module>;
const Pack = record({ weapons: list(Weapon), kits: u8, modules: list(Module) });
export type Pack = ValueOf<typeof Pack>;
const Lift = record({ number: u16, pack: Pack, left: Weapon });
export type Lift = ValueOf<typeof Lift>;
const BotStep = record({ id: u16, motion: Motion });
export type BotStep = ValueOf<typeof BotStep>;
const Lead = record({ bots: list(BotStep) });
export type Lead = ValueOf<typeof Lead>;
const BotShot = record({ id: u16, shot: Shot });
export type BotShot = ValueOf<typeof BotShot>;
const BotLift = record({ id: u16, lift: Lift });
export type BotLift = ValueOf<typeof BotLift>;
const BotBoard = record({ id: u16, number: u8 });
export type BotBoard = ValueOf<typeof BotBoard>;
const BotPark = record({ id: u16, place: Park });
export type BotPark = ValueOf<typeof BotPark>;
const BotPack = record({ id: u16, pack: Pack });
export type BotPack = ValueOf<typeof BotPack>;
const Mount = record({ number: u8 });
export type Mount = ValueOf<typeof Mount>;
const Person = record({ id: u16, name: text, bot: bool });
export type Person = ValueOf<typeof Person>;
const City = record({ by: u16, scene: Scene, salute: f64 });
export type City = ValueOf<typeof City>;
const Taken = record({ column: u16, row: u16, by: u16, until: f64 });
export type Taken = ValueOf<typeof Taken>;
const Welcome = record({ id: u16, time: f64, tick: u16, people: list(Person), city: list(City), crates: list(Taken) });
export type Welcome = ValueOf<typeof Welcome>;
const Left = record({ id: u16 });
export type Left = ValueOf<typeof Left>;
const Neighbor = record({ id: u16, health: u8, stars: u8, motion: Motion });
export type Neighbor = ValueOf<typeof Neighbor>;
const Snapshot = record({ time: f64, neighbors: list(Neighbor) });
export type Snapshot = ValueOf<typeof Snapshot>;
const Dot = record({ id: u16, mode: Mode, x: f32, y: f32 });
export type Dot = ValueOf<typeof Dot>;
const Overview = record({ dots: list(Dot) });
export type Overview = ValueOf<typeof Overview>;
const Pong = record({ stamp: f64, time: f64 });
export type Pong = ValueOf<typeof Pong>;
const Reason = choice(['version', 'full']);
export type Reason = ValueOf<typeof Reason>;
const Refused = record({ reason: Reason });
export type Refused = ValueOf<typeof Refused>;
const Fired = record({ id: u16, weapon: Weapon, quiet: bool, rays: list(Ray) });
export type Fired = ValueOf<typeof Fired>;
const Struck = record({ by: u16, left: u8 });
export type Struck = ValueOf<typeof Struck>;
const Died = record({ id: u16, by: u16, weapon: Weapon });
export type Died = ValueOf<typeof Died>;
const Patrol = record({ id: u16, officers: list(Officer) });
export type Patrol = ValueOf<typeof Patrol>;
const Replied = record({ id: u16, number: u8, ray: Ray });
export type Replied = ValueOf<typeof Replied>;
const Wounded = record({ by: u16, number: u8, damage: u8 });
export type Wounded = ValueOf<typeof Wounded>;
const Rammed = record({ by: u16, car: u8, target: u16, officer: u8, x: f32, y: f32, spin: f32 });
export type Rammed = ValueOf<typeof Rammed>;
const Phase = choice(['gathering', 'flight', 'fight', 'over']);
export type Phase = ValueOf<typeof Phase>;
const Circle = record({ x: f32, y: f32, radius: f32 });
export type Circle = ValueOf<typeof Circle>;
const Flight = record({ x: f32, y: f32, height: f32, vx: f32, vy: f32, since: f64, until: f64 });
export type Flight = ValueOf<typeof Flight>;
const Zone = record({ stage: u8, from: Circle, to: Circle, since: f64, until: f64, harm: u8 });
export type Zone = ValueOf<typeof Zone>;
const Round = record({ phase: Phase, until: f64, place: text, camp: Circle, flight: Flight, zone: Zone, fighters: u8, left: u8, waiting: u8 });
export type Round = ValueOf<typeof Round>;
const Placed = record({ id: u16, place: u8, kills: u8 });
export type Placed = ValueOf<typeof Placed>;
const Parked = record({ number: u8, x: f32, y: f32, height: f32, yaw: angle, driver: u16 });
export type Parked = ValueOf<typeof Parked>;
const Cars = record({ cars: list(Parked) });
export type Cars = ValueOf<typeof Cars>;
const Bag = record({ number: u16, pack: Pack, x: f32, y: f32, height: f32 });
export type Bag = ValueOf<typeof Bag>;
const Bags = record({ bags: list(Bag) });
export type Bags = ValueOf<typeof Bags>;
const Bot = record({ id: u16, health: u8, motion: Motion, pack: Pack });
export type Bot = ValueOf<typeof Bot>;
const Herd = record({ bots: list(Bot) });
export type Herd = ValueOf<typeof Herd>;
const Healed = record({ left: u8 });
export type Healed = ValueOf<typeof Healed>;
const Lifted = record({ number: u16, by: u16, pack: Pack, left: Weapon });
export type Lifted = ValueOf<typeof Lifted>;
const Scooter = record({ place: Parked, charge: f32 });
export type Scooter = ValueOf<typeof Scooter>;
const Scooters = record({ scooters: list(Scooter) });
export type Scooters = ValueOf<typeof Scooters>;
const Stock = record({ number: u16, cell: Take, pack: Pack });
export type Stock = ValueOf<typeof Stock>;
const Crates = record({ crates: list(Stock) });
export type Crates = ValueOf<typeof Crates>;

const CLIENT = {
  hello: [1, Hello],
  move: [2, Motion],
  ping: [3, Ping],
  shoot: [4, Shot],
  harm: [5, Harm],
  change: [6, Change],
  police: [7, Force],
  reply: [8, Reply],
  wanted: [9, Wanted],
  ram: [10, Ram],
  take: [11, Take],
  ready: [12, Ready],
  board: [13, Board],
  park: [14, Park],
  heal: [15, Heal],
  lift: [16, Lift],
  lead: [17, Lead],
  botshoot: [18, BotShot],
  botlift: [19, BotLift],
  botboard: [20, BotBoard],
  botpark: [21, BotPark],
  pack: [22, Pack],
  botpack: [23, BotPack],
  mount: [24, Mount],
  dismount: [25, Park],
} as const;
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
  police: [12, Patrol],
  replied: [13, Replied],
  wounded: [14, Wounded],
  rammed: [15, Rammed],
  taken: [16, Taken],
  round: [17, Round],
  placed: [18, Placed],
  cars: [19, Cars],
  bags: [20, Bags],
  herd: [21, Herd],
  healed: [22, Healed],
  lifted: [23, Lifted],
  scooters: [24, Scooters],
  crates: [25, Crates],
} as const;

export type ClientMessage = MessageOf<typeof CLIENT>;
export type ServerMessage = MessageOf<typeof SERVER>;

export const encode = createEncoder(CLIENT);
export const decode = createDecoder(SERVER);
