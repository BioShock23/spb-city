use std::collections::BTreeMap;
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

use axum::body::Bytes;
use tokio::sync::{mpsc, oneshot, watch};
use tokio::time::{Instant, MissedTickBehavior, interval};
use tracing::info;

use crate::city::{Outcome, SharedCity};
use crate::crates::Crates;
use crate::protocol::{
    Change, ClientMessage, Died, Fired, Left, Motion, Officer, Overview, Patrol, PlayerId, Pong, Ram, Rammed, Replied,
    Reply, ServerMessage, Shot, Snapshot, Struck, Take, Welcome, Wounded,
};
use crate::world::{Limits, World};

const COMMANDS: usize = 1024;
const EVENTS: usize = 256;
const OVERVIEW_EVERY: Duration = Duration::from_secs(1);
const REPORT_EVERY: Duration = Duration::from_secs(60);

enum Command {
    Join {
        name: String,
        reply: oneshot::Sender<Option<(PlayerId, Inbox)>>,
    },
    Travel {
        id: PlayerId,
        motion: Motion,
    },
    Ping {
        id: PlayerId,
        stamp: f64,
    },
    Shoot {
        id: PlayerId,
        shot: Shot,
    },
    Harm {
        id: PlayerId,
        left: u8,
    },
    Change {
        id: PlayerId,
        change: Change,
    },
    Police {
        id: PlayerId,
        officers: Vec<Officer>,
    },
    Wanted {
        id: PlayerId,
        stars: u8,
    },
    Reply {
        id: PlayerId,
        reply: Reply,
    },
    Ram {
        id: PlayerId,
        ram: Ram,
    },
    Take {
        id: PlayerId,
        cell: Take,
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
}

fn mailbox() -> (Outbox, Inbox) {
    let (events, events_in) = mpsc::channel(EVENTS);
    let (snapshot, snapshot_in) = watch::channel(Bytes::new());
    let (overview, overview_in) = watch::channel(Bytes::new());
    (
        Outbox {
            events,
            snapshot,
            overview,
            alone: true,
        },
        Inbox {
            events: events_in,
            snapshot: snapshot_in,
            overview: overview_in,
        },
    )
}

#[derive(Clone)]
pub struct Hub {
    commands: mpsc::Sender<Command>,
    online: Arc<AtomicUsize>,
}

impl Hub {
    pub fn start(limits: Limits, tick: Duration) -> Self {
        let (commands, inbox) = mpsc::channel(COMMANDS);
        let online = Arc::new(AtomicUsize::new(0));
        let room = Room {
            world: World::new(limits),
            city: SharedCity::default(),
            crates: Crates::default(),
            outboxes: BTreeMap::new(),
            started: Instant::now(),
            tick,
            slowest: Duration::ZERO,
        };
        tokio::spawn(room.run(inbox, online.clone()));
        Self { commands, online }
    }

    pub fn online(&self) -> usize {
        self.online.load(Ordering::Relaxed)
    }

    pub fn alive(&self) -> bool {
        !self.commands.is_closed()
    }

    pub async fn join(&self, name: String) -> Option<(PlayerId, Inbox)> {
        let (reply, answer) = oneshot::channel();
        self.commands.send(Command::Join { name, reply }).await.ok()?;
        answer.await.ok()?
    }

    pub async fn receive(&self, id: PlayerId, message: ClientMessage) {
        let command = match message {
            ClientMessage::Move(motion) => Command::Travel { id, motion },
            ClientMessage::Ping(ping) => Command::Ping { id, stamp: ping.stamp },
            ClientMessage::Shoot(shot) => Command::Shoot { id, shot },
            ClientMessage::Harm(harm) => Command::Harm { id, left: harm.left },
            ClientMessage::Change(change) => Command::Change { id, change },
            ClientMessage::Police(force) => Command::Police {
                id,
                officers: force.officers,
            },
            ClientMessage::Wanted(wanted) => Command::Wanted {
                id,
                stars: wanted.stars,
            },
            ClientMessage::Reply(reply) => Command::Reply { id, reply },
            ClientMessage::Ram(ram) => Command::Ram { id, ram },
            ClientMessage::Take(cell) => Command::Take { id, cell },
            ClientMessage::Hello(_) => return,
        };
        let _ = self.commands.send(command).await;
    }

    pub async fn leave(&self, id: PlayerId) {
        let _ = self.commands.send(Command::Leave { id }).await;
    }
}

struct Room {
    world: World,
    city: SharedCity,
    crates: Crates,
    outboxes: BTreeMap<PlayerId, Outbox>,
    started: Instant,
    tick: Duration,
    slowest: Duration,
}

impl Room {
    async fn run(mut self, mut inbox: mpsc::Receiver<Command>, online: Arc<AtomicUsize>) {
        let mut tick = interval(self.tick);
        let mut overview = interval(OVERVIEW_EVERY);
        tick.set_missed_tick_behavior(MissedTickBehavior::Skip);
        overview.set_missed_tick_behavior(MissedTickBehavior::Skip);
        let mut report = interval(REPORT_EVERY);
        loop {
            tokio::select! {
                command = inbox.recv() => match command {
                    Some(command) => self.obey(command),
                    None => return,
                },
                due = tick.tick() => {
                    self.show_neighbors();
                    self.slowest = self.slowest.max(due.elapsed());
                },
                _ = overview.tick() => self.show_overview(),
                _ = report.tick() => self.report(),
            }
            online.store(self.world.count(), Ordering::Relaxed);
        }
    }

    fn now(&self) -> f64 {
        self.started.elapsed().as_secs_f64() * 1000.0
    }

    fn obey(&mut self, command: Command) {
        match command {
            Command::Join { name, reply } => {
                let _ = reply.send(self.join(&name));
            }
            Command::Travel { id, motion } => {
                let now = self.now();
                self.world.travel(id, motion, now);
            }
            Command::Ping { id, stamp } => {
                let pong = ServerMessage::Pong(Pong {
                    stamp,
                    time: self.now(),
                });
                self.tell(id, pong.encode().into());
            }
            Command::Shoot { id, shot } => self.shoot(id, shot),
            Command::Harm { id, left } => {
                let now = self.now();
                self.world.harm(id, left, now);
            }
            Command::Change { id, change } => self.change(id, change),
            Command::Police { id, officers } => {
                let now = self.now();
                if let Some(officers) = self.world.police(id, officers, now) {
                    self.show(id, &ServerMessage::Police(Patrol { id, officers }));
                }
            }
            Command::Wanted { id, stars } => self.world.wanted(id, stars),
            Command::Reply { id, reply } => {
                let Reply { number, ray } = reply;
                if self.world.fires(id, number, &ray) {
                    self.show(id, &ServerMessage::Replied(Replied { id, number, ray }));
                }
            }
            Command::Ram { id, ram } => {
                if self.world.rams(id, &ram, self.now()) {
                    let Ram {
                        car,
                        target,
                        officer,
                        x,
                        y,
                        spin,
                    } = ram;
                    let rammed = Rammed {
                        by: id,
                        car,
                        officer,
                        x,
                        y,
                        spin,
                    };
                    self.tell(target, ServerMessage::Rammed(rammed).encode().into());
                }
            }
            Command::Take { id, cell } => self.take(id, &cell),
            Command::Leave { id } => self.leave(id),
        }
    }

    fn shoot(&mut self, id: PlayerId, shot: Shot) {
        let Some(harmed) = self.world.shoot(id, &shot, self.now()) else {
            return;
        };
        let Shot { weapon, rays } = shot;
        self.show(id, &ServerMessage::Fired(Fired { id, weapon, rays }));
        for hurt in harmed.police {
            let wounded = Wounded {
                by: id,
                number: hurt.number,
                damage: hurt.damage,
            };
            self.tell(hurt.owner, ServerMessage::Wounded(wounded).encode().into());
        }
        for wound in harmed.players {
            let struck = Struck {
                by: id,
                left: wound.left,
            };
            self.tell(wound.victim, ServerMessage::Struck(struck).encode().into());
            if wound.left == 0 {
                self.announce(&ServerMessage::Died(Died {
                    id: wound.victim,
                    by: id,
                    weapon,
                }));
            }
        }
    }

    /// Не вышло сменить: игрок всё равно узнаёт, как в городе на самом деле.
    fn change(&mut self, id: PlayerId, change: Change) {
        let outcome = self.city.change(id, change, self.now());
        let Some(city) = self.city.show() else { return };
        let message = ServerMessage::City(city);
        match outcome {
            Outcome::Changed => self.announce(&message),
            Outcome::Kept => self.tell(id, message.encode().into()),
        }
    }

    /// Ящик достаётся первому. Опоздавший узнаёт, кто его опередил.
    fn take(&mut self, id: PlayerId, cell: &Take) {
        let now = self.now();
        if !self.world.reaches(id, cell, now) {
            return;
        }
        match self.crates.take(id, cell, now) {
            Ok(taken) => self.announce(&ServerMessage::Taken(taken)),
            Err(taken) => self.tell(id, ServerMessage::Taken(taken).encode().into()),
        }
    }

    fn join(&mut self, name: &str) -> Option<(PlayerId, Inbox)> {
        let people = self.world.people();
        let person = self.world.join(name)?;
        let id = person.id;
        self.announce(&ServerMessage::Joined(person));
        let (outbox, inbox) = mailbox();
        self.outboxes.insert(id, outbox);
        let welcome = Welcome {
            id,
            time: self.now(),
            tick: self.tick.as_millis() as u16,
            people,
            city: self.city.show().into_iter().collect(),
            crates: self.crates.taken(self.now()),
        };
        self.tell(id, ServerMessage::Welcome(welcome).encode().into());
        Some((id, inbox))
    }

    fn leave(&mut self, id: PlayerId) {
        self.outboxes.remove(&id);
        if self.world.leave(id) {
            self.announce(&ServerMessage::Left(Left { id }));
        }
        if self.world.count() == 0 {
            self.city.forget();
        }
    }

    fn announce(&mut self, message: &ServerMessage) {
        let bytes = Bytes::from(message.encode());
        for id in Vec::from_iter(self.outboxes.keys().copied()) {
            self.tell(id, bytes.clone());
        }
    }

    fn tell(&mut self, id: PlayerId, bytes: Bytes) {
        let Some(outbox) = self.outboxes.get(&id) else { return };
        if outbox.events.try_send(bytes).is_err() {
            self.leave(id);
        }
    }

    /// Всем, кто рядом с игроком.
    fn show(&self, id: PlayerId, message: &ServerMessage) {
        let bytes = Bytes::from(message.encode());
        for witness in self.world.witnesses(id) {
            self.hint(witness, bytes.clone());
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
            let neighbors = self.world.neighbors(id, time);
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
        if self.world.count() > 0 {
            info!(online = self.world.count(), slowest_ms, "за минуту");
        }
    }

    fn show_overview(&mut self) {
        if self.outboxes.is_empty() {
            return;
        }
        let overview = Bytes::from(
            ServerMessage::Overview(Overview {
                dots: self.world.dots(),
            })
            .encode(),
        );
        for outbox in self.outboxes.values() {
            outbox.overview.send_replace(overview.clone());
        }
    }
}
