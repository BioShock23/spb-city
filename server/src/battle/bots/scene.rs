use crate::battle::bots::bot::{Bot, Goal};
use crate::battle::bots::point::Point;
use crate::battle::bots::senses::Fighter;
use crate::protocol::{Circle, Mode, Parked, PlayerId, Zone};

/// Что один бот знает о другом.
pub struct Other {
    pub id: PlayerId,
    pub mode: Mode,
    pub place: Point,
    pub armed: bool,
    pub target: Option<PlayerId>,
    pub goal: Option<Goal>,
    pub crate_number: Option<u16>,
    pub car: Option<u8>,
}

impl From<&Bot> for Other {
    fn from(bot: &Bot) -> Self {
        Self {
            id: bot.id,
            mode: bot.mode,
            place: bot.place,
            armed: bot.gun.is_some(),
            target: bot.target,
            goal: bot.goal,
            crate_number: bot.wanted_crate(),
            car: bot.car,
        }
    }
}

/// Что происходит вокруг ботов прямо сейчас.
pub struct Scene<'a> {
    pub now: f64,
    pub fighters: Vec<Fighter>,
    pub others: Vec<Other>,
    /// Откуда недавно стреляли.
    pub noises: Vec<Point>,
    pub zone: Zone,
    pub circle: Circle,
    /// Все машины боя.
    pub cars: &'a [Parked],
}

impl Scene<'_> {
    /// Машины, в которых никого нет.
    pub fn parked(&self) -> impl Iterator<Item = &Parked> {
        self.cars.iter().filter(|car| car.driver == 0)
    }

    pub fn others_than(&self, id: PlayerId) -> impl Iterator<Item = &Other> {
        self.others.iter().filter(move |other| other.id != id)
    }

    pub fn find(&self, id: PlayerId) -> Option<&Fighter> {
        self.fighters.iter().find(|fighter| fighter.id == id)
    }

    /// Сколько ботов целится в этого бойца.
    pub fn hunters(&self, id: PlayerId) -> usize {
        self.others.iter().filter(|other| other.target == Some(id)).count()
    }

    /// Идёт ли уже кто-то к этому ящику.
    pub fn is_claimed(&self, number: u16) -> bool {
        self.others.iter().any(|other| other.crate_number == Some(number))
    }
}
