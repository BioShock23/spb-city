use crate::battle::bots::bot::Bot;
use crate::battle::bots::ground::Ground;
use crate::battle::bots::marksmanship::chest_of;
use crate::battle::bots::point::Point;
use crate::protocol::{Mode, PlayerId, Stance};

const EYES: f32 = 1.62;
const VIEW: f32 = 95.0;
const FOCUS: f32 = 0.45;
const SENSE: f32 = 7.0;
/// Парапланериста замечают, когда он уже низко.
const LOW_GLIDER: f32 = 14.0;
const TALL_GAP: f32 = 3.0;
const CROWD: usize = 3;
const CROWDED: f32 = 45.0;
const KEEP: f32 = 0.75;

/// Живой боец, каким его видят остальные.
#[derive(Debug, Clone, Copy)]
pub struct Fighter {
    pub id: PlayerId,
    pub human: bool,
    pub mode: Mode,
    pub stance: Stance,
    pub place: Point,
    pub height: f32,
    pub vx: f32,
    pub vy: f32,
}

impl Fighter {
    fn is_target(&self) -> bool {
        matches!(self.mode, Mode::Walk | Mode::Car) || self.mode.is_in_air() && self.height < LOW_GLIDER
    }
}

pub fn is_in_view(bot: &Bot, place: Point) -> bool {
    let away = bot.place.away(place);
    away < SENSE || away < VIEW && bot.place.ahead_and_aside(bot.yaw, place).0 / away > FOCUS
}

/// Дома между ними нет. Высокую цель, например на крыше, проверяет только точный луч.
pub fn is_in_sight(ground: &Ground, bot: &Bot, fighter: &Fighter) -> bool {
    (fighter.height - bot.height).abs() > TALL_GAP || ground.sees(bot.place, fighter.place)
}

/// Кого бот замечает: ближайшего на виду. Прежнюю цель меняет неохотно, а на человека не набрасываются всей толпой.
/// hunters: сколько ботов уже целится в этого бойца.
pub fn spot_target(
    bot: &Bot,
    fighters: &[Fighter],
    ground: &Ground,
    hunters: impl Fn(PlayerId) -> usize,
) -> Option<Fighter> {
    let cost = |fighter: &Fighter| {
        let away = bot.place.away(fighter.place);
        let own = bot.target == Some(fighter.id);
        match (own, fighter.human && hunters(fighter.id) >= CROWD) {
            (true, _) => away * KEEP,
            (false, true) => away + CROWDED,
            (false, false) => away,
        }
    };
    let seen = fighters
        .iter()
        .filter(|fighter| fighter.id != bot.id && fighter.is_target() && is_in_view(bot, fighter.place));
    let mut seen = Vec::from_iter(seen.map(|fighter| (cost(fighter), fighter)));
    seen.sort_by(|one, two| one.0.total_cmp(&two.0));
    seen.into_iter()
        .map(|(_, fighter)| *fighter)
        .find(|fighter| is_in_sight(ground, bot, fighter))
}

/// Видно ли грудь цели из-за углов, машин и крыш.
pub fn can_hit(ground: &Ground, bot: &Bot, target: &Fighter) -> bool {
    let near = if target.mode == Mode::Car { 3.5 } else { 0.7 };
    let chest = chest_of(target.height, target.mode, target.stance);
    ground.is_shot_clear((bot.place, bot.height + EYES), (target.place, chest), near)
}
