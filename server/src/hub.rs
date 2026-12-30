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
use crate::scenario::{Letter, Scenario, To};
use crate::town::Town;
use crate::world::Limits;

const COMMANDS: usize = 1024;
const EVENTS: usize = 256;
const OVERVIEW_EVERY: Duration = Duration::from_secs(1);
const REPORT_EVERY: Duration = Duration::from_secs(60);

enum Command {
    Join {
        name: String,
        ticket: String,
        seat: OwnedSemaphorePermit,
        reply: Reply,
    },
    Resume {
        ticket: String,
        seat: OwnedSemaphorePermit,
        reply: Reply,
    },
    Say {
        visit: Visit,
        message: ClientMessage,
    },
    Leave(Visit),
    Lose(Visit),
}

type Reply = oneshot::Sender<Option<(Visit, Inbox)>>;

/// Игрок и номер его соединения: вернувшийся не отвечает за своё старое соединение.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Visit {
    pub id: PlayerId,
    number: u32,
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
    visit: Visit,
    /// Место на сервере освобождается вместе с ящиком.
    _seat: OwnedSemaphorePermit,
}

fn mailbox(visit: Visit, seat: OwnedSemaphorePermit) -> (Outbox, Inbox) {
    let (events, events_in) = mpsc::channel(EVENTS);
    let (snapshot, snapshot_in) = watch::channel(Bytes::new());
    let (overview, overview_in) = watch::channel(Bytes::new());
    (
        Outbox {
            events,
            snapshot,
            overview,
            alone: true,
            visit,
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
    async fn join(&self, name: String, ticket: String, seat: OwnedSemaphorePermit) -> Option<Entrance> {
        let (reply, answer) = oneshot::channel();
        let command = Command::Join {
            name,
            ticket,
            seat,
            reply,
        };
        self.0.send(command).await.ok()?;
        self.entrance(answer.await.ok()??, false)
    }

    async fn resume(&self, ticket: String, seat: OwnedSemaphorePermit) -> Option<Entrance> {
        let (reply, answer) = oneshot::channel();
        self.0.send(Command::Resume { ticket, seat, reply }).await.ok()?;
        self.entrance(answer.await.ok()??, true)
    }

    fn entrance(&self, (visit, inbox): (Visit, Inbox), back: bool) -> Option<Entrance> {
        let door = self.clone();
        Some(Entrance {
            door,
            visit,
            back,
            inbox,
        })
    }

    pub async fn receive(&self, visit: Visit, message: ClientMessage) {
        let _ = self.0.send(Command::Say { visit, message }).await;
    }

    pub async fn leave(&self, visit: Visit) {
        let _ = self.0.send(Command::Leave(visit)).await;
    }

    /// Оборвалась связь: комната может подержать место.
    pub async fn lose(&self, visit: Visit) {
        let _ = self.0.send(Command::Lose(visit)).await;
    }
}

pub struct Entrance {
    pub door: Door,
    pub visit: Visit,
    pub back: bool,
    pub inbox: Inbox,
}

/// Разводит людей по комнатам: одна на весь город и по одной на каждый бой.
#[derive(Clone)]
pub struct Hub {
    town: Door,
    gathering: Arc<Mutex<Option<Door>>>,
    /// Все открытые бои: среди них ищут место вернувшегося.
    fields: Arc<Mutex<Vec<Door>>>,
    tour: Arc<Mutex<Tour>>,
    battles: Arc<AtomicUsize>,
    seats: Arc<Semaphore>,
    limits: Limits,
    tick: Duration,
    settings: Settings,
}

impl Hub {
    pub fn start(limits: Limits, tick: Duration, settings: Settings) -> Self {
        let town = Town::new(limits, tick.as_millis() as u16);
        Self {
            town: open_room(Box::new(town), tick, None),
            gathering: Arc::default(),
            fields: Arc::default(),
            tour: Arc::new(Mutex::new(Tour::new(RandomState::new().hash_one("tour")))),
            battles: Arc::default(),
            seats: Arc::new(Semaphore::new(limits.players)),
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

    pub async fn join(&self, name: String, game: Game, ticket: String) -> Option<Entrance> {
        match game {
            Game::City => self.town.join(name, ticket, self.seat()?).await,
            Game::Battle => match self.resume(&ticket).await {
                None => self.join_battle(name, ticket).await,
                entrance => entrance,
            },
        }
    }

    async fn resume(&self, ticket: &str) -> Option<Entrance> {
        if ticket.is_empty() {
            return None;
        }
        let fields = {
            let mut fields = self.fields.lock().await;
            fields.retain(|door| !door.0.is_closed());
            fields.clone()
        };
        for door in fields {
            if let Some(entrance) = door.resume(ticket.into(), self.seat()?).await {
                return Some(entrance);
            }
        }
        None
    }

    /// Пока один ищет себе бой, остальные ждут: иначе одновременно вошедшие друзья попадут в разные комнаты.
    async fn join_battle(&self, name: String, ticket: String) -> Option<Entrance> {
        let mut gathering = self.gathering.lock().await;
        if let Some(door) = &*gathering
            && let Some(entrance) = door.join(name.clone(), ticket.clone(), self.seat()?).await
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
        self.fields.lock().await.push(door.clone());
        door.join(name, ticket, seat).await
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
        tickets: BTreeMap::new(),
        away: BTreeMap::new(),
        visits: 0,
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
    tickets: BTreeMap<PlayerId, String>,
    /// У кого оборвалась связь и до какого времени за ним держат место.
    away: BTreeMap<PlayerId, f64>,
    visits: u32,
    started: Instant,
    tick: Duration,
    slowest: Duration,
    /// Есть только у комнаты, которая исчезает вместе с последним человеком.
    closes: Option<Counted>,
}

impl Room {
    async fn run(mut self, mut inbox: mpsc::Receiver<Command>) {
        let beats = self.scenario.beats();
        let mut beat = 0;
        let mut tick = interval(self.tick / beats);
        let mut overview = interval(OVERVIEW_EVERY);
        tick.set_missed_tick_behavior(MissedTickBehavior::Skip);
        overview.set_missed_tick_behavior(MissedTickBehavior::Skip);
        let mut report = interval(REPORT_EVERY);
        loop {
            tokio::select! {
                command = inbox.recv() => match command {
                    Some(command) => {
                        self.obey(command);
                        if self.is_deserted() {
                            return;
                        }
                    }
                    None => return,
                },
                due = tick.tick() => {
                    if self.give_up() && self.is_deserted() {
                        return;
                    }
                    self.scenario.step(self.now());
                    self.deliver();
                    beat = (beat + 1) % beats;
                    if beat == 0 {
                        self.show_neighbors();
                    }
                    self.slowest = self.slowest.max(due.elapsed());
                },
                _ = overview.tick() => self.show_overview(),
                _ = report.tick() => self.report(),
            }
        }
    }

    fn now(&self) -> f64 {
        self.started.elapsed().as_secs_f64() * 1000.0
    }

    fn obey(&mut self, command: Command) {
        let now = self.now();
        match command {
            Command::Join {
                name,
                ticket,
                seat,
                reply,
            } => {
                if let Err(Some((visit, _))) = reply.send(self.join(&name, ticket, seat)) {
                    self.leave(visit.id);
                }
            }
            Command::Resume { ticket, seat, reply } => {
                if let Err(Some((visit, _))) = reply.send(self.resume(&ticket, seat)) {
                    self.lose(visit.id);
                }
            }
            Command::Say { visit, .. } | Command::Leave(visit) | Command::Lose(visit) if !self.is_here(visit) => {}
            Command::Say {
                visit: Visit { id, .. },
                message: ClientMessage::Ping(ping),
            } => {
                let pong = ServerMessage::Pong(Pong {
                    stamp: ping.stamp,
                    time: now,
                });
                self.tell(id, pong.encode().into());
            }
            Command::Say { visit, message } => self.scenario.receive(visit.id, message, now),
            Command::Leave(visit) => self.leave(visit.id),
            Command::Lose(visit) => self.lose(visit.id),
        }
        self.deliver();
    }

    fn is_here(&self, visit: Visit) -> bool {
        self.outboxes.get(&visit.id).is_some_and(|outbox| outbox.visit == visit)
    }

    fn is_deserted(&self) -> bool {
        self.closes.is_some() && self.outboxes.is_empty() && self.away.is_empty()
    }

    fn join(&mut self, name: &str, ticket: String, seat: OwnedSemaphorePermit) -> Option<(Visit, Inbox)> {
        let welcome = self.scenario.join(name, self.now())?;
        self.tickets.insert(welcome.id, ticket);
        Some(self.admit(welcome, seat))
    }

    /// Прежнее соединение сервер мог ещё не считать пропавшим: новое его сменяет.
    fn resume(&mut self, ticket: &str, seat: OwnedSemaphorePermit) -> Option<(Visit, Inbox)> {
        let (&id, _) = self.tickets.iter().find(|(_, known)| *known == ticket)?;
        let welcome = self.scenario.resume(id, self.now())?;
        self.away.remove(&id);
        Some(self.admit(welcome, seat))
    }

    fn admit(&mut self, welcome: Welcome, seat: OwnedSemaphorePermit) -> (Visit, Inbox) {
        self.visits += 1;
        let visit = Visit {
            id: welcome.id,
            number: self.visits,
        };
        let (outbox, inbox) = mailbox(visit, seat);
        self.outboxes.insert(visit.id, outbox);
        self.tell(visit.id, ServerMessage::Welcome(welcome).encode().into());
        (visit, inbox)
    }

    fn leave(&mut self, id: PlayerId) {
        self.outboxes.remove(&id);
        self.away.remove(&id);
        if self.tickets.remove(&id).is_some() {
            self.scenario.leave(id, self.now());
        }
    }

    fn lose(&mut self, id: PlayerId) {
        let patience = self.scenario.patience();
        if patience <= 0.0 {
            return self.leave(id);
        }
        if self.outboxes.remove(&id).is_some() {
            self.away.insert(id, self.now() + patience);
        }
    }

    /// Не дождались: место освобождается. Отвечает, ушёл ли кто-нибудь.
    fn give_up(&mut self) -> bool {
        let now = self.now();
        let late = Vec::from_iter(self.away.iter().filter(|&(_, &until)| until <= now).map(|(&id, _)| id));
        for &id in &late {
            self.leave(id);
        }
        !late.is_empty()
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
            self.lose(id);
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
            let neighbors = world.neighbors(id, time);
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
        let online = self.outboxes.len();
        if online > 0 {
            let game = if self.closes.is_some() { "бой" } else { "город" };
            info!(game, online, slowest_ms, "за минуту");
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
