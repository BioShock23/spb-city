use crate::battle::bots::bot::Bot;
use crate::battle::bots::gun::Gun;
use crate::battle::bots::point::Point;
use crate::battle::bots::senses::Fighter;
use crate::protocol::{Mode, Ray, Stance};
use crate::random::Dice;

/// Сколько здоровья в секунду снимает средняя очередь вблизи по неподвижному. Разное оружие опасно примерно одинаково.
const POWER: f32 = 34.0;
/// Бег мешает попасть: чем больше, тем сильнее.
const DODGE: f32 = 0.16;
/// По другим ботам стреляют хуже, иначе бой кончится раньше последнего круга.
const RIVAL: f32 = 0.62;
/// По человеку стреляют заметно лучше, но пристреливаются не сразу.
const HUMAN: Human = Human {
    power: 60.0,
    dodge: 0.09,
    warming: 1200.0,
    cold: 0.45,
};
const BEYOND: f32 = 14.0;
const CHEST: f32 = 1.3;
const SEAT: f32 = 0.9;

struct Human {
    power: f32,
    dodge: f32,
    /// За сколько миллисекунд пристреливаются и какая доля силы есть сразу.
    warming: f32,
    cold: f32,
}

/// На сколько метров опускается грудь, как в браузере: client/src/shared/stance.ts.
fn lowered(stance: Stance) -> f32 {
    match stance {
        Stance::Stand => 0.0,
        Stance::Crouch => 0.62,
        Stance::Slide => 0.86,
        Stance::Ride => -0.15,
    }
}

pub fn chest_of(height: f32, mode: Mode, stance: Stance) -> f32 {
    height
        + if mode == Mode::Car {
            SEAT
        } else {
            CHEST - lowered(stance) * 0.9
        }
}

/// Шанс попасть одной пулей или дробиной. aimed: сколько миллисекунд бот уже держит цель.
pub fn hit_chance(bot: &Bot, gun: &Gun, target: &Fighter, aimed: f64) -> f32 {
    let away = bot.place.away(target.place);
    let close = (1.2 - away / gun.handling.reach * 1.05).clamp(0.12, 1.0);
    let (dodge, power) = if target.human {
        let warmed = (aimed as f32 / HUMAN.warming).clamp(0.0, 1.0);
        (HUMAN.dodge, HUMAN.power * (HUMAN.cold + (1.0 - HUMAN.cold) * warmed))
    } else {
        (DODGE, POWER * RIVAL)
    };
    let moving = 1.0 / (1.0 + target.vx.hypot(target.vy) * dodge);
    let steady = 1.0 / (1.0 + bot.moving * 0.07);
    let interval = (gun.interval() / 1000.0) as f32;
    let volley = gun.rules.damage * gun.rules.rays as f32;
    (power * bot.skill * close * moving * steady * interval / volley).clamp(0.01, gun.handling.most)
}

/// Куда ушли пули одного выстрела. Мимо летят рядом с целью и дальше неё, чтобы было видно, во что попали.
pub fn aim_rays(bot: &Bot, gun: &Gun, target: &Fighter, hit: f32, dice: &mut Dice) -> Vec<Ray> {
    let from = bot.place;
    let away = from.away(target.place).max(0.01);
    let (ux, uy) = ((target.place.x - from.x) / away, (target.place.y - from.y) / away);
    let beside = |place: Point, side: f32| Point::new(place.x + uy * side, place.y - ux * side);
    let muzzle = chest_of(bot.height, bot.mode, bot.stance);
    let chest = chest_of(target.height, target.mode, target.stance);
    let wide = 0.4 + away * gun.handling.spread;
    let pellets = gun.rules.rays;
    let mut ray = || {
        if dice.happens(hit) {
            let place = beside(target.place, dice.between(-0.15, 0.15));
            return Ray {
                x: place.x,
                y: place.y,
                height: chest + dice.between(-0.35, 0.2),
                target: target.id,
                officer: 0,
            };
        }
        let (side, up) = if pellets > 1 {
            (dice.between(0.4, wide + 0.3), dice.between(-wide, wide))
        } else {
            (dice.between(0.45, 1.5), dice.between(-0.5, 0.8))
        };
        let share = (away + BEYOND) / away;
        let place = from.toward(beside(target.place, side * dice.side()), share);
        Ray {
            x: place.x,
            y: place.y,
            height: (muzzle + (chest + up - muzzle) * share).max(0.1),
            target: 0,
            officer: 0,
        }
    };
    (0..pellets).map(|_| ray()).collect()
}
