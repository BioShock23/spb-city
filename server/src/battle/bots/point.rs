use std::f32::consts::TAU;

use crate::protocol::{Circle, Motion, Parked};
use crate::random::Dice;

/// Место на карте: x на восток, y на север. Курс считается от севера по часовой стрелке.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Point {
    pub x: f32,
    pub y: f32,
}

impl Point {
    pub const fn new(x: f32, y: f32) -> Self {
        Self { x, y }
    }

    pub fn away(self, other: Self) -> f32 {
        (self.x - other.x).hypot(self.y - other.y)
    }

    pub fn heading_to(self, other: Self) -> f32 {
        (other.x - self.x).atan2(other.y - self.y)
    }

    pub fn moved(self, heading: f32, length: f32) -> Self {
        Self::new(self.x + heading.sin() * length, self.y + heading.cos() * length)
    }

    pub fn toward(self, other: Self, share: f32) -> Self {
        Self::new(self.x + (other.x - self.x) * share, self.y + (other.y - self.y) * share)
    }

    /// Насколько place впереди и насколько правее того, кто стоит здесь и смотрит по курсу yaw.
    pub fn ahead_and_aside(self, yaw: f32, place: Self) -> (f32, f32) {
        let (dx, dy) = (place.x - self.x, place.y - self.y);
        let (sin, cos) = yaw.sin_cos();
        (dx * sin + dy * cos, dx * cos - dy * sin)
    }
}

impl From<&Motion> for Point {
    fn from(motion: &Motion) -> Self {
        Self::new(motion.x, motion.y)
    }
}

impl From<&Parked> for Point {
    fn from(car: &Parked) -> Self {
        Self::new(car.x, car.y)
    }
}

impl From<&Circle> for Point {
    fn from(circle: &Circle) -> Self {
        Self::new(circle.x, circle.y)
    }
}

/// Внутри круга, не ближе margin метров к его краю.
pub fn is_inside(circle: &Circle, place: Point, margin: f32) -> bool {
    place.away(circle.into()) <= circle.radius - margin
}

/// Точка внутри круга, все места равновероятны. share: какую долю радиуса занять.
pub fn somewhere_in(circle: &Circle, share: f32, dice: &mut Dice) -> Point {
    let (heading, away) = (dice.between(0.0, TAU), dice.share().sqrt() * circle.radius * share);
    Point::from(circle).moved(heading, away)
}

/// Приводит угол к промежутку от -π до π.
pub fn wrap(angle: f32) -> f32 {
    let (sin, cos) = angle.sin_cos();
    sin.atan2(cos)
}
