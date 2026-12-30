use std::f32::consts::TAU;

use crate::battle::bots::bot::Bot;
use crate::battle::bots::crates::Crate;
use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::{Point, is_inside, somewhere_in};
use crate::battle::bots::scene::Scene;
use crate::protocol::Circle;
use crate::random::Dice;

const RUN_ESTIMATE: f32 = 4.2;
const DETOUR: f32 = 1.45;
const INSIDE: f32 = 0.85;
const CANDIDATES: usize = 9;
const CROWD: f32 = 28.0;
const STEPS: usize = 11;
const EDGE: f32 = 2.0;
/// Возле стрельбы ящик хуже на столько метров.
const SCARY: f32 = 70.0;
const DANGER: f32 = 35.0;

/// Чего бот хочет от шага в бою.
#[derive(Debug, Clone, Copy)]
pub enum Wish {
    Cover,
    Flee,
    /// Держать столько метров до врага.
    Distance(f32),
}

/// Пора ли к новому кругу. walk: сколько метров идти до его середины на самом деле, если известно.
/// Нетерпеливые уходят рано, наглые в последний момент.
pub fn must_move(bot: &Bot, scene: &Scene, walk: Option<f32>) -> bool {
    if !is_inside(&scene.circle, bot.place, EDGE) {
        return true;
    }
    let deep = scene.zone.to.radius * INSIDE;
    let straight = bot.place.away((&scene.zone.to).into()) - deep;
    if straight <= 0.0 {
        return false;
    }
    let left = walk.map_or(straight * DETOUR, |walk| straight.max(walk - deep));
    scene.now > scene.zone.until - f64::from(left / RUN_ESTIMATE + bot.character.early) * 1000.0
}

/// Точка внутри круга, куда можно дойти, лучше в near метрах от бота. Чужой толпы избегает.
pub fn choose_spot(
    bot: &Bot,
    circle: &Circle,
    near: f32,
    ground: &Ground,
    scene: &Scene,
    dice: &mut Dice,
) -> Option<Point> {
    let (mut best, mut least) = (None, f32::INFINITY);
    for _ in 0..CANDIDATES {
        let spot = somewhere_in(circle, INSIDE, dice);
        if !ground.is_connected(spot) {
            continue;
        }
        let others = scene.others_than(bot.id);
        let crowd = others.filter(|other| other.place.away(spot) < CROWD).count();
        let cost = (bot.place.away(spot) - near).abs() + crowd as f32 * 60.0 + dice.between(0.0, 40.0);
        if cost < least {
            (best, least) = (Some(spot), cost);
        }
    }
    best
}

/// Ближайший ящик не дальше farthest метров, лучше такой, который не останется за кругом.
pub fn choose_crate<'a>(
    bot: &Bot,
    crates: impl Iterator<Item = &'a Crate>,
    scene: &Scene,
    noises: &[Point],
    farthest: f32,
) -> Option<&'a Crate> {
    let next = &scene.zone.to;
    let cost = |place: Point| {
        let outside = (place.away(next.into()) - next.radius).max(0.0);
        let scary = noises.iter().any(|noise| noise.away(place) < DANGER);
        bot.place.away(place) + outside * 0.7 + if scary { SCARY } else { 0.0 }
    };
    crates
        .map(|one| (cost(one.place), one))
        .filter(|&(cost, _)| cost < farthest)
        .min_by(|one, two| one.0.total_cmp(&two.0))
        .map(|(_, one)| one)
}

/// Куда шагнуть в бою: рядом, по прямой, не в стену.
pub fn choose_footing(
    bot: &Bot,
    enemy: Point,
    wish: Wish,
    ground: &Ground,
    scene: &Scene,
    dice: &mut Dice,
) -> Option<Point> {
    let reach = match wish {
        Wish::Cover | Wish::Flee => (4.0, 17.0),
        Wish::Distance(_) => (2.5, 7.0),
    };
    let (mut best, mut most) = (None, f32::NEG_INFINITY);
    for _ in 0..STEPS {
        let away = dice.between(reach.0, reach.1);
        let spot = bot.place.moved(dice.between(0.0, TAU), away);
        if !is_inside(&scene.circle, spot, EDGE) || !ground.is_clear(bot.place, spot) {
            continue;
        }
        let gap = spot.away(enemy);
        let hidden = !ground.sees(spot, enemy);
        let when_hidden = |worth| if hidden { worth } else { 0.0 };
        let others = scene.others_than(bot.id);
        let crowd = others.filter(|other| other.place.away(spot) < 3.0).count();
        let worth = dice.between(0.0, 4.0) - crowd as f32 * 6.0
            + match wish {
                Wish::Cover => when_hidden(30.0 - away),
                Wish::Flee => gap + when_hidden(25.0),
                Wish::Distance(wanted) => when_hidden(-20.0) - (gap - wanted).abs() * 0.7,
            };
        if worth > most {
            (best, most) = (Some(spot), worth);
        }
    }
    best
}
