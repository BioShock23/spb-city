use std::f32::consts::{FRAC_PI_2, FRAC_PI_4};

use crate::battle::bots::bot::Bot;
use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::{Point, is_inside, somewhere_in, wrap};
use crate::protocol::{Circle, Flight};
use crate::random::Dice;

const CANDIDATES: usize = 7;
const TRIES: usize = 40;
const ROOM: f32 = 4.0;
/// Как близко к ящику садиться и сколько места оставить другим.
const BESIDE: (f32, f32) = (4.0, 14.0);
const ELBOW: f32 = 35.0;
const CRATES: usize = 25;
const SHARE: f32 = 0.85;
const SPEED: f32 = 14.0;
const TURN: f32 = 1.3;
const SINK: Sink = Sink {
    least: 2.5,
    most: 10.0,
    last: 7.6,
};
const APPROACH: f32 = 30.0;
const NEAR: f32 = 14.0;
const ORBIT: f32 = 3.0;
const ORBIT_SPEED: f32 = 1.4;
const FIRST: f64 = 1200.0;
const LAST: f64 = 700.0;
/// Падение без купола, как у игрока.
const FALL: Fall = Fall {
    sink: 46.0,
    along: 34.0,
    ahead: 38.0,
    push: 20.0,
    grip: 1.1,
    gather: 0.9,
};
/// Купол гасит скорость падения.
const BRAKING: f32 = 2.2;
/// Сколько метров под куполом пролетает вперёд за метр спуска, с запасом.
const GLIDING: f32 = 1.5;
/// Дальше от пути самолёта падением уже не долететь.
const FALL_REACH: f32 = 260.0;

/// Скорость спуска под куполом.
struct Sink {
    least: f32,
    most: f32,
    last: f32,
}

struct Fall {
    sink: f32,
    along: f32,
    ahead: f32,
    push: f32,
    /// Как быстро воздух разворачивает тело и разгоняет вниз.
    grip: f32,
    gather: f32,
}

/// Скорость падения, пока купол её не погасил.
#[derive(Debug, Clone, Copy)]
pub struct Drop {
    sink: f32,
    vx: f32,
    vy: f32,
}

/// Где искать место приземления.
pub struct Search<'a> {
    pub ground: &'a Ground,
    pub circle: &'a Circle,
    /// Места, которые уже выбрали другие.
    pub taken: &'a [Point],
    /// Путь самолёта: дальше от него не долететь.
    pub flight: Option<&'a Flight>,
}

impl Search<'_> {
    fn is_near_route(&self, place: Point) -> bool {
        self.flight.is_none_or(|flight| {
            let across = (place.x - flight.x) * flight.vy - (place.y - flight.y) * flight.vx;
            across.abs() / flight.vx.hypot(flight.vy).max(1.0) < FALL_REACH
        })
    }

    fn is_good(&self, place: Point) -> bool {
        self.ground.is_wide(place, ROOM) && self.ground.is_connected(place)
    }

    fn room(&self, place: Point) -> f32 {
        let gaps = self.taken.iter().map(|taken| taken.away(place));
        gaps.fold(f32::INFINITY, f32::min)
    }

    /// Место у ящика, к которому больше никто не летит.
    pub fn by_crate(&self, mut crates: Vec<Point>, dice: &mut Dice) -> Option<Point> {
        crates.retain(|&place| {
            is_inside(self.circle, place, self.circle.radius * (1.0 - SHARE))
                && self.is_near_route(place)
                && self.room(place) > ELBOW
        });
        dice.shuffle(&mut crates);
        crates.into_iter().take(CRATES).find_map(|place| {
            (0..8)
                .map(|turn| place.moved(turn as f32 * FRAC_PI_4, dice.between(BESIDE.0, BESIDE.1)))
                .find(|&spot| self.is_good(spot))
        })
    }

    /// Из нескольких свободных мест самое далёкое от чужих.
    pub fn anywhere(&self, dice: &mut Dice) -> Option<Point> {
        (0..TRIES)
            .map(|_| somewhere_in(self.circle, SHARE, dice))
            .filter(|&place| self.is_near_route(place) && self.is_good(place))
            .take(CANDIDATES)
            .max_by(|&one, &two| self.room(one).total_cmp(&self.room(two)))
    }
}

/// Когда прыгать, чтобы долететь: около ближайшей к месту точки пути, у каждого по-своему.
pub fn jump_moment(flight: &Flight, spot: Point, dice: &mut Dice) -> f64 {
    let speed = (flight.vx * flight.vx + flight.vy * flight.vy).max(1.0);
    let along = ((spot.x - flight.x) * flight.vx + (spot.y - flight.y) * flight.vy) / speed;
    let abeam = flight.since + f64::from(along + dice.between(-6.0, 0.5)) * 1000.0;
    let first = flight.since + FIRST + f64::from(dice.between(0.0, 1500.0));
    let last = flight.until - LAST - f64::from(dice.between(0.0, 800.0));
    abeam.max(first).min(last)
}

/// С какой высоты раскрыть купол: пониже, но чтобы хватило долететь до места.
fn opening_height(away: f32, boldness: f32) -> f32 {
    (95.0 - boldness * 45.0).max(45.0 + away / GLIDING)
}

/// Один шаг падения к месту. Возвращает true, когда пора раскрывать купол.
pub fn fall(bot: &mut Bot, spot: Point, floor: f32, dt: f32) -> bool {
    let mut drop = bot.drop.unwrap_or(Drop {
        sink: 0.0,
        vx: bot.yaw.sin() * FALL.push,
        vy: bot.yaw.cos() * FALL.push,
    });
    let away = bot.place.away(spot);
    let heading = bot.place.heading_to(spot);
    let speed = FALL.ahead.min(away * 0.6);
    let (turned, gathered) = (1.0 - (-dt * FALL.grip).exp(), 1.0 - (-dt * FALL.gather).exp());
    drop.vx += (heading.sin() * speed - drop.vx) * turned;
    drop.vy += (heading.cos() * speed - drop.vy) * turned;
    drop.sink += (FALL.sink + (FALL.along - FALL.sink) * (speed / FALL.ahead) - drop.sink) * gathered;
    if away > 5.0 {
        bot.turn(heading, TURN * 2.0 * dt);
    }
    bot.place = Point::new(bot.place.x + drop.vx * dt, bot.place.y + drop.vy * dt);
    bot.height = (bot.height - drop.sink * dt).max(floor + 1.0);
    bot.drop = Some(drop);
    bot.height - floor < opening_height(bot.place.away(spot), bot.character.boldness)
}

/// Один шаг под парапланом: сначала к месту, над ним по спирали вниз. Возвращает true, когда бот сел.
pub fn glide(bot: &mut Bot, spot: Point, floor: f32, dt: f32) -> bool {
    let away = bot.place.away(spot);
    let above = bot.height - floor;
    if let Some(drop) = &mut bot.drop {
        drop.sink *= (-dt * BRAKING).exp();
        bot.height = (bot.height - drop.sink * dt).max(floor + 0.1);
    }
    bot.drop = bot.drop.filter(|drop| drop.sink >= 1.0);
    if away > NEAR {
        bot.turn(bot.place.heading_to(spot), TURN * dt);
        bot.place = bot.place.moved(bot.yaw, SPEED * dt);
        let least = if above > APPROACH { SINK.least } else { 0.6 };
        bot.height -= ((above - APPROACH) / (away / SPEED)).clamp(least, SINK.most) * dt;
    } else {
        let orbit = bot.orbit.unwrap_or(bot.yaw) + ORBIT_SPEED * dt;
        bot.orbit = Some(orbit);
        let to = spot.moved(orbit, ORBIT * (above / 12.0).clamp(0.1, 1.0));
        let share = SPEED * 0.6 * dt / bot.place.away(to).max(0.01);
        bot.place = bot.place.toward(to, share.min(1.0));
        bot.turn(wrap(orbit + FRAC_PI_2), TURN * 2.0 * dt);
        bot.height -= SINK.last * dt;
    }
    if bot.height > floor {
        return false;
    }
    bot.height = floor;
    true
}
