use crate::protocol::{ClientMessage, PlayerId, ServerMessage, Welcome};
use crate::world::World;

/// Погонщик: программа рядом с сервером, которая ведёт всех ботов боя. Среди людей его нет.
pub const DROVER: PlayerId = PlayerId::MAX;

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
    /// Пускает погонщика. None: здесь он не нужен.
    fn drive(&mut self, _now: f64) -> Option<Welcome> {
        None
    }
    fn leave(&mut self, id: PlayerId, now: f64);
    fn receive(&mut self, id: PlayerId, message: ClientMessage, now: f64);
    fn step(&mut self, now: f64);
    fn mail(&mut self) -> Vec<Letter>;
    fn world(&self) -> &World;
}
