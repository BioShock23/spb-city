use crate::protocol::{ClientMessage, PlayerId, ServerMessage, Welcome};
use crate::world::World;

/// Кому доставить сообщение.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum To {
    All,
    Others(PlayerId),
    One(PlayerId),
    /// Всем, кто рядом с этим игроком. Отстающему такое сообщение может не прийти.
    Near(PlayerId),
}

#[derive(Debug, Clone, PartialEq)]
pub struct Letter {
    pub to: To,
    pub message: ServerMessage,
}

/// Письма игрокам, которые комната ещё не разослала.
#[derive(Default)]
pub struct Mail(Vec<Letter>);

impl Mail {
    pub fn send(&mut self, to: To, message: ServerMessage) {
        self.0.push(Letter { to, message });
    }

    pub fn take(&mut self) -> Vec<Letter> {
        std::mem::take(&mut self.0)
    }
}

/// По каким правилам живёт комната. Сети и часов правила не знают: время в миллисекундах приходит аргументом.
pub trait Scenario: Send {
    /// None: новых не берём.
    fn join(&mut self, name: &str, now: f64) -> Option<Welcome>;
    fn leave(&mut self, id: PlayerId, now: f64);
    /// Сколько миллисекунд держать место за тем, у кого оборвалась связь.
    fn patience(&self) -> f64 {
        0.0
    }
    /// Вернулся тот, за кем держали место.
    fn resume(&mut self, _id: PlayerId, _now: f64) -> Option<Welcome> {
        None
    }
    fn receive(&mut self, id: PlayerId, message: ClientMessage, now: f64);
    fn step(&mut self, now: f64);
    /// Сколько шагов приходится на один снимок для игроков.
    fn beats(&self) -> u32 {
        1
    }
    fn mail(&mut self) -> Vec<Letter>;
    fn world(&self) -> &World;
    fn place_rider(&mut self, id: PlayerId, position: crate::protocol::Motion, now: f64);
    /// Transfer the parked vehicle reservation atomically. Personal cars have no fleet entry.
    fn pass_wheel(&mut self, _owner: PlayerId, _next: PlayerId) -> bool {
        true
    }
    fn driver_allowed(&self, _id: PlayerId) -> bool {
        true
    }
    fn rider_allowed(&self, id: PlayerId, now: f64) -> bool {
        self.world().on_foot(id, now).is_some()
    }
}
