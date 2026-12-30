use std::f32::consts::TAU;

use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::{Point, is_inside};
use crate::battle::bots::scene::Scene;
use crate::protocol::PlayerId;
use crate::random::Dice;

const TRIES: usize = 18;
const REACH: (f32, f32) = (1.5, 13.0);
const PEEKS: usize = 8;
const PEEK: (f32, f32) = (1.4, 2.4);
const BEHIND_CAR: [f32; 5] = [1.0, 1.6, 2.2, 2.8, 3.4];
const BODY: (f32, f32) = (2.2, 0.95);
const ROOM: f32 = 3.0;
const TOO_CLOSE: f32 = 6.0;
const EDGE: f32 = 2.0;

/// Место, где прячется бот, и место, откуда он стреляет.
#[derive(Debug, Clone, Copy)]
pub struct Cover {
    pub hide: Point,
    pub peek: Point,
    /// За машиной: там надо пригнуться.
    pub low: bool,
}

/// Ищет, за чем спрятаться от врага: за углом дома или за машиной.
pub struct Covers<'a> {
    pub ground: &'a Ground,
    pub scene: &'a Scene<'a>,
}

impl Covers<'_> {
    fn is_car(&self, place: Point) -> bool {
        let inside = |car| {
            let car: &crate::protocol::Parked = car;
            let (along, aside) = Point::from(car).ahead_and_aside(car.yaw.0, place);
            along.abs() < BODY.0 && aside.abs() < BODY.1
        };
        self.scene.parked().any(inside) || self.ground.is_still(place)
    }

    /// Между местом и врагом стоит машина, причём вплотную к месту.
    fn is_behind_car(&self, place: Point, enemy: Point) -> bool {
        let away = place.away(enemy);
        away >= TOO_CLOSE
            && BEHIND_CAR
                .iter()
                .any(|step| self.is_car(place.toward(enemy, step / away)))
    }

    fn peek_from(&self, hide: Point, enemy: Point, dice: &mut Dice) -> Option<Point> {
        (0..PEEKS)
            .map(|turn| hide.moved(turn as f32 * TAU / PEEKS as f32, dice.between(PEEK.0, PEEK.1)))
            .find(|&place| self.ground.is_clear(hide, place) && !self.is_car(place) && self.ground.sees(place, enemy))
    }

    fn cover_at(&self, hide: Point, enemy: Point, dice: &mut Dice) -> Option<Cover> {
        if self.ground.sees(hide, enemy) {
            return self.is_behind_car(hide, enemy).then_some(Cover {
                hide,
                peek: hide,
                low: true,
            });
        }
        let peek = self.peek_from(hide, enemy, dice)?;
        Some(Cover { hide, peek, low: false })
    }

    fn is_good(&self, id: PlayerId, from: Point, hide: Point, enemy: Point) -> bool {
        let is_taken = || {
            let mut others = self.scene.others.iter().filter(|other| other.id != id);
            others.any(|other| other.place.away(hide) < ROOM)
        };
        hide.away(enemy) >= TOO_CLOSE
            && is_inside(&self.scene.circle, hide, EDGE)
            && self.ground.is_open(hide)
            && !self.is_car(hide)
            && self.ground.is_clear(from, hide)
            && !is_taken()
    }

    /// Ближайшее укрытие, до которого можно дойти по прямой.
    pub fn find(&self, id: PlayerId, from: Point, enemy: Point, dice: &mut Dice) -> Option<Cover> {
        let (mut best, mut least) = (None, f32::INFINITY);
        for index in 0..TRIES {
            let away = if index == 0 {
                0.0
            } else {
                dice.between(REACH.0, REACH.1)
            };
            let hide = from.moved(dice.between(0.0, TAU), away);
            let closer = (from.away(enemy) - hide.away(enemy)).max(0.0);
            let cost = away - closer * 0.4;
            if cost < least
                && self.is_good(id, from, hide, enemy)
                && let Some(cover) = self.cover_at(hide, enemy, dice)
            {
                (best, least) = (Some(cover), cost);
            }
        }
        best
    }

    /// Прячет ли укрытие до сих пор: враг мог обойти.
    pub fn holds(&self, cover: &Cover, enemy: Point) -> bool {
        if cover.low {
            self.is_behind_car(cover.hide, enemy)
        } else {
            !self.ground.sees(cover.hide, enemy)
        }
    }
}
