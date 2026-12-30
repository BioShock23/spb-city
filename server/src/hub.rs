use std::collections::{BTreeMap, VecDeque};
use std::hash::{BuildHasher, RandomState};
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

use axum::body::Bytes;
use tokio::sync::{Mutex, OwnedSemaphorePermit, Semaphore, mpsc, oneshot, watch};
use tokio::time::{Instant, MissedTickBehavior, interval};
use tracing::info;

use crate::battle::{Battle, Settings, Tour};
use crate::protocol::{ClientMessage, Game, Overview, PlayerId, Pong, ServerMessage, Snapshot, Welcome};
use crate::scenario::{DROVER, Letter, Scenario, To};
use crate::town::Town;
use crate::world::Limits;

const COMMANDS: usize = 1024;
const EVENTS: usize = 256;
/// Сколько боёв ждут погонщика. Лишние обходятся без него.
const UNDRIVEN: usize = 64;
const OVERVIEW_EVERY: Duration = Duration::from_secs(1);
const REPORT_EVERY: Duration = Duration::from_secs(60);

enum Command {
    Join {
        name: String,
        seat: OwnedSemaphorePermit,
        reply: oneshot::Sender<Option<(PlayerId, Inbox)>>,
    },
    Drive {
        reply: oneshot::Sender<Option<(PlayerId, Inbox)>>,
    },
    Say {
        id: PlayerId,
        message: ClientMessage,
    },
    Leave {
        id: PlayerId,
    },
}

pub struct Inbox {
    pub events: mpsc::Receiver<Bytes>,
    pub snapshot: watch::Receiver<Bytes>,
    pub overview: watch::Receiver<Bytes>,
}

struct Outbox {
    events: mpsc::Sender<Bytes>,
    snapshot: watch::Sender<Bytes>,
    overview: watch::Sender<Bytes>,
    alone: bool,
    /// Место на сервере освобождается вместе с ящиком. Погонщик места не занимает.
    _seat: Option<OwnedSemaphorePermit>,
}

fn mailbox(seat: Option<OwnedSemaphorePermit>) -> (Outbox, Inbox) {
    let (events, events_in) = mpsc::channel(EVENTS);
    let (snapshot, snapshot_in) = watch::channel(Bytes::new());
    let (overview, overview_in) = watch::channel(Bytes::new());
    (
        Outbox {
            events,
            snapshot,
            overview,
            alone: true,
            _seat: seat,
        },
        Inbox {
            events: events_in,
            snapshot: snapshot_in,
            overview: overview_in,
        },
    )
}

/// Дверь в комнату: всё, что нужно соединению.
#[derive(Clone)]
pub struct Door(mpsc::Sender<Command>);

impl Door {
    async fn join(&self, name: String, seat: OwnedSemaphorePermit) -> Option<Entrance> {
        let (reply, answer) = oneshot::channel();
        self.enter(Command::Join { name, seat, reply }, answer).await
    }

    async fn drive(&self) -> Option<Entrance> {
        let (reply, answer) = oneshot::channel();
        self.enter(Command::Drive { reply }, answer).await
    }

    async fn enter(&self, command: Command, answer: oneshot::Receiver<Option<(PlayerId, Inbox)>>) -> Option<Entrance> {
        self.0.send(command).await.ok()?;
        let (id, inbox) = answer.await.ok()??;
        let door = self.clone();
        Some(Entrance { door, id, inbox })
    }

    pub async fn receive(&self, id: PlayerId, message: ClientMessage) {
        let _ = self.0.send(Command::Say { id, message }).await;
    }

    pub async fn leave(&self, id: PlayerId) {
        let _ = self.0.send(Command::Leave { id }).await;
    }
}

pub struct Entrance {
    pub door: Door,
    pub id: PlayerId,
    pub inbox: Inbox,
}

/// Разводит людей по комнатам: одна на весь город и по одной на каждый бой.
#[derive(Clone)]
pub struct Hub {
    town: Door,
    gathering: Arc<Mutex<Option<Door>>>,
    tour: Arc<Mutex<Tour>>,
    battles: Arc<AtomicUsize>,
    seats: Arc<Semaphore>,
    offers: mpsc::Sender<Door>,
    undriven: Arc<Mutex<mpsc::Receiver<Door>>>,
    limits: Limits,
    tick: Duration,
    settings: Settings,
}

impl Hub {
    pub fn start(limits: Limits, tick: Duration, settings: Settings) -> Self {
        let town = Town::new(limits, tick.as_millis() as u16);
        let (offers, undriven) = mpsc::channel(UNDRIVEN);
        Self {
            town: open_room(Box::new(town), tick, None),
            gathering: Arc::default(),
            tour: Arc::new(Mutex::new(Tour::new(RandomState::new().hash_one("tour")))),
            battles: Arc::default(),
            seats: Arc::new(Semaphore::new(limits.players)),
            offers,
            undriven: Arc::new(Mutex::new(undriven)),
            limits,
            tick,
            settings,
        }
    }

    pub fn online(&self) -> usize {
        self.limits.players - self.seats.available_permits()
    }

    pub fn battles(&self) -> usize {
        self.battles.load(Ordering::Relaxed)
    }

    pub fn alive(&self) -> bool {
        !self.town.0.is_closed()
    }

    pub async fn join(&self, name: String, game: Game) -> Option<Entrance> {
        match game {
            Game::City => self.town.join(name, self.seat()?).await,
            Game::Battle => self.join_battle(name).await,
        }
    }

    /// Пока один ищет себе бой, остальные ждут: иначе одновременно вошедшие друзья попадут в разные комнаты.
    async fn join_battle(&self, name: String) -> Option<Entrance> {
        let mut gathering = self.gathering.lock().await;
        if let Some(door) = &*gathering
            && let Some(entrance) = door.join(name.clone(), self.seat()?).await
        {
            return Some(entrance);
        }
        let seat = self.seat()?;
        let seed = RandomState::new().hash_one(self.battles());
        let battle = Battle::new(
            seed,
            self.tour.lock().await.choose(),
            0.0,
            self.settings,
            self.limits,
            self.tick.as_millis() as u16,
        );
        let door = open_room(Box::new(battle), self.tick, Some(Counted::new(&self.battles)));
        *gathering = Some(door.clone());
        let entrance = door.join(name, seat).await;
        self.offer(door);
        entrance
    }

    /// Ждёт бой без погонщика и пускает в него.
    pub async fn drive(&self) -> Option<Entrance> {
        loop {
            let door = self.undriven.lock().await.recv().await?;
            if let Some(entrance) = door.drive().await {
                return Some(entrance);
            }
        }
    }

    /// Бой остался без погонщика.
    pub fn offer(&self, door: Door) {
        if !door.0.is_closed() {
            let _ = self.offers.try_send(door);
        }
    }

    fn seat(&self) -> Option<OwnedSemaphorePermit> {
        self.seats.clone().try_acquire_owned().ok()
    }
}

/// Пока жив, комната считается открытой.
struct Counted(Arc<AtomicUsize>);

impl Counted {
    fn new(count: &Arc<AtomicUsize>) -> Self {
        count.fetch_add(1, Ordering::Relaxed);
        Self(count.clone())
    }
}

impl Drop for Counted {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::Relaxed);
    }
}

fn open_room(scenario: Box<dyn Scenario>, tick: Duration, closes: Option<Counted>) -> Door {
    let (commands, inbox) = mpsc::channel(COMMANDS);
    let room = Room {
        scenario,
        outboxes: BTreeMap::new(),
        started: Instant::now(),
        tick,
        slowest: Duration::ZERO,
        closes,
    };
    tokio::spawn(room.run(inbox));
    Door(commands)
}

/// Единственный владелец своего мира: принимает команды, рассылает письма и снимки.
struct Room {
    scenario: Box<dyn Scenario>,
    outboxes: BTreeMap<PlayerId, Outbox>,
    started: Instant,
    tick: Duration,
    slowest: Duration,
    /// Есть только у комнаты, которая исчезает вместе с последним человеком.
    closes: Option<Counted>,
}

impl Room {
    async fn run(mut self, mut inbox: mpsc::Receiver<Command>) {
        let mut tick = interval(self.tick);
        let mut overview = interval(OVERVIEW_EVERY);
        tick.set_missed_tick_behavior(MissedTickBehavior::Skip);
        overview.set_missed_tick_behavior(MissedTickBehavior::Skip);
        let mut report = interval(REPORT_EVERY);
        loop {
            tokio::select! {
                command = inbox.recv() => match command {
                    Some(command) => {
                        self.obey(command);
                        if self.closes.is_some() && self.people() == 0 {
                            return;
                        }
                    }
                    None => return,
                },
                due = tick.tick() => {
                    self.scenario.step(self.now());
                    self.deliver();
                    self.show_neighbors();
                    self.slowest = self.slowest.max(due.elapsed());
                },
                _ = overview.tick() => self.show_overview(),
                _ = report.tick() => self.report(),
            }
        }
    }

    fn people(&self) -> usize {
        self.outboxes.keys().filter(|&&id| id != DROVER).count()
    }

    fn now(&self) -> f64 {
        self.started.elapsed().as_secs_f64() * 1000.0
    }

    fn obey(&mut self, command: Command) {
        let now = self.now();
        match command {
            Command::Join { name, seat, reply } => {
                if let Err(Some((id, _))) = reply.send(self.join(&name, seat)) {
                    self.leave(id);
                }
            }
            Command::Drive { reply } => {
                if let Err(Some((id, _))) = reply.send(self.drive()) {
                    self.leave(id);
                }
            }
            Command::Say { id, .. } if !self.outboxes.contains_key(&id) => {}
            Command::Say {
                id,
                message: ClientMessage::Ping(ping),
            } => {
                let pong = ServerMessage::Pong(Pong {
                    stamp: ping.stamp,
                    time: now,
                });
                self.tell(id, pong.encode().into());
            }
            Command::Say { id, message } => self.scenario.receive(id, message, now),
            Command::Leave { id } => self.leave(id),
        }
        self.deliver();
    }

    fn join(&mut self, name: &str, seat: OwnedSemaphorePermit) -> Option<(PlayerId, Inbox)> {
        let welcome = self.scenario.join(name, self.now())?;
        Some(self.settle(welcome, Some(seat)))
    }

    fn drive(&mut self) -> Option<(PlayerId, Inbox)> {
        let welcome = self.scenario.drive(self.now())?;
        Some(self.settle(welcome, None))
    }

    fn settle(&mut self, welcome: Welcome, seat: Option<OwnedSemaphorePermit>) -> (PlayerId, Inbox) {
        let id = welcome.id;
        let (outbox, inbox) = mailbox(seat);
        self.outboxes.insert(id, outbox);
        self.tell(id, ServerMessage::Welcome(welcome).encode().into());
        (id, inbox)
    }

    fn leave(&mut self, id: PlayerId) {
        if self.outboxes.remove(&id).is_some() {
            self.scenario.leave(id, self.now());
        }
    }

    /// Пока письма разносятся, кто-то может отстать и выйти, тогда появляются новые.
    fn deliver(&mut self) {
        let mut letters = VecDeque::from(self.scenario.mail());
        while let Some(Letter { to, message }) = letters.pop_front() {
            let bytes = Bytes::from(message.encode());
            match to {
                To::One(id) => self.tell(id, bytes),
                To::All => self.announce(&bytes, None),
                To::Others(id) => self.announce(&bytes, Some(id)),
                To::Near(id) => {
                    for witness in self.scenario.world().witnesses(id) {
                        self.hint(witness, bytes.clone());
                    }
                    self.hint(DROVER, bytes);
                }
            }
            letters.extend(self.scenario.mail());
        }
    }

    fn announce(&mut self, bytes: &Bytes, except: Option<PlayerId>) {
        for id in Vec::from_iter(self.outboxes.keys().copied()) {
            if Some(id) != except {
                self.tell(id, bytes.clone());
            }
        }
    }

    fn tell(&mut self, id: PlayerId, bytes: Bytes) {
        let Some(outbox) = self.outboxes.get(&id) else { return };
        if outbox.events.try_send(bytes).is_err() {
            self.leave(id);
        }
    }

    /// Чужой выстрел и чужую полицию можно и пропустить: из-за них отстающего не отключаем.
    fn hint(&self, id: PlayerId, bytes: Bytes) {
        if let Some(outbox) = self
            .outboxes
            .get(&id)
            .filter(|outbox| outbox.events.capacity() > EVENTS / 2)
        {
            let _ = outbox.events.try_send(bytes);
        }
    }

    fn show_neighbors(&mut self) {
        let time = self.now();
        for (&id, outbox) in &mut self.outboxes {
            let world = self.scenario.world();
            let neighbors = if id == DROVER {
                world.crowd(time)
            } else {
                world.neighbors(id, time)
            };
            let alone = neighbors.is_empty();
            if !(alone && outbox.alone) {
                let snapshot = ServerMessage::Snapshot(Snapshot { time, neighbors });
                outbox.snapshot.send_replace(snapshot.encode().into());
            }
            outbox.alone = alone;
        }
    }

    /// Рассылка медленнее TICK_MS значит, что сервер не успевает.
    fn report(&mut self) {
        let slowest_ms = std::mem::take(&mut self.slowest).as_millis() as u64;
        let online = self.people();
        if online > 0 {
            let game = if self.closes.is_some() { "бой" } else { "город" };
            let driven = self.outboxes.contains_key(&DROVER);
            info!(game, online, driven, slowest_ms, "за минуту");
        }
    }

    fn show_overview(&mut self) {
        if self.outboxes.is_empty() {
            return;
        }
        let dots = self.scenario.world().dots();
        let overview = Bytes::from(ServerMessage::Overview(Overview { dots }).encode());
        for outbox in self.outboxes.values() {
            outbox.overview.send_replace(overview.clone());
        }
    }
}
