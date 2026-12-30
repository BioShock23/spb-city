use crate::battle::bots::bot::Bot;
use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::Point;
use crate::battle::bots::scene::Scene;
use crate::protocol::Mode;

const TURNS: [f32; 9] = [0.0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3];
const PASSED: f32 = 1.0;
const REACHED: f32 = 0.15;
const PERSONAL: f32 = 1.7;
const PUSH: f32 = 1.4;
const CAR: f32 = 2.4;
const CLIMB: f32 = 12.0;
const WEDGED: f32 = 0.6;
/// Кто приближается медленнее этой доли шага, тот упёрся: вдоль машины у тротуара можно сползать по миллиметру.
const CREEP: f32 = 0.2;

/// Ходьба бота.
pub struct Walk<'a> {
    pub ground: &'a Ground,
    pub scene: &'a Scene<'a>,
}

impl Walk<'_> {
    fn is_blocked(&self, from: Point, to: Point) -> bool {
        if !self.ground.is_open(to) && self.ground.is_open(from) {
            return true;
        }
        self.scene.parked().any(|car| {
            let away = to.away(car.into());
            away < CAR && from.away(car.into()) > away
        })
    }

    fn put(&self, bot: &mut Bot, place: Point, dt: f32) -> bool {
        let Some(height) = self.ground.height_at(place, bot.height) else {
            return false;
        };
        bot.place = place;
        bot.height = if (height - bot.height).abs() < 0.02 {
            height
        } else {
            bot.height + (height - bot.height) * (dt * CLIMB).min(1.0)
        };
        true
    }

    /// Шаг к точке. Возвращает направление шага или None, если идти некуда.
    pub fn step_to(&self, bot: &mut Bot, point: Point, pace: f32, dt: f32) -> Option<f32> {
        let length = (pace * dt).min(bot.place.away(point));
        if length < 0.001 {
            return None;
        }
        let heading = bot.place.heading_to(point);
        TURNS.map(|turn| heading + turn * bot.side).into_iter().find(|&way| {
            self.try_step(bot, bot.place.moved(way, length))
                .is_some_and(|to| self.put(bot, to, dt))
        })
    }

    /// Куда приведёт шаг в to. Между машиной и стеной бот иногда упирается: застрявший идёт по карте, не глядя на машины.
    /// Если машина у тротуара почти не пускает, стоит попробовать другую сторону.
    fn try_step(&self, bot: &Bot, to: Point) -> Option<Point> {
        let from = bot.place;
        if bot.stuck > WEDGED && self.ground.is_clear(from, to) {
            return Some(to);
        }
        let slid = self.ground.slide(from, to);
        (!self.is_blocked(from, slid) && from.away(slid) > from.away(to) * CREEP).then_some(slid)
    }

    /// Угол можно срезать, только если дальше прямая дорога, иначе надо дойти до самой точки.
    fn is_passed(&self, bot: &Bot) -> bool {
        let away = bot.place.away(bot.path[0]);
        away < REACHED
            || away < PASSED
                && bot
                    .path
                    .get(1)
                    .is_none_or(|&next| self.ground.is_clear(bot.place, next))
    }

    /// Идёт по своему пути. Возвращает направление шага или None, когда стоит.
    pub fn follow(&self, bot: &mut Bot, pace: f32, dt: f32) -> Option<f32> {
        while !bot.path.is_empty() && self.is_passed(bot) {
            bot.path.remove(0);
        }
        let point = *bot.path.first()?;
        let best = bot
            .leg
            .filter(|&(known, _)| known == point)
            .map_or(f32::INFINITY, |(_, best)| best);
        let way = self.step_to(bot, point, pace, dt);
        let away = bot.place.away(point);
        bot.stuck = if best - away > pace * dt * CREEP {
            (bot.stuck - dt * 2.0).max(0.0)
        } else {
            bot.stuck + dt
        };
        bot.leg = Some((point, best.min(away)));
        way
    }

    pub fn keep_apart(&self, bot: &mut Bot, dt: f32) {
        for other in &self.scene.others {
            let gap = bot.place.away(other.place);
            if other.id == bot.id || other.mode != Mode::Walk || !(0.01..=PERSONAL).contains(&gap) {
                continue;
            }
            let place = other.place.toward(bot.place, 1.0 + PUSH * dt / gap);
            if !self.is_blocked(bot.place, place) {
                self.put(bot, place, dt);
            }
        }
    }
}
