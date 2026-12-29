use std::f32::consts::TAU;

use crate::arenas::Arena;
use crate::protocol::{Flight, Mode, Motion, Stance, Weapon};
use crate::random::Dice;
use crate::wire::Angle;

const HEIGHT: f32 = 320.0;
const SPEED: f32 = 45.0;
/// Самолёт появляется и пропадает чуть за границей круга, но и над маленьким летит не меньше двух таких отрезков.
const MARGIN: f32 = 75.0;
const SHORTEST: f32 = 425.0;
/// Как далеко от середины может пройти путь, доля радиуса.
const ASIDE: f32 = 1.0 / 3.0;

/// Прямая, по которой полетит самолёт, пока неизвестно, во сколько.
pub struct Route {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    lasts: f64,
}

impl Route {
    pub fn new(arena: &Arena, haste: f64, dice: &mut Dice) -> Self {
        let (turn, aside) = (dice.between(0.0, TAU), arena.radius * dice.between(-ASIDE, ASIDE));
        let (ux, uy) = (turn.sin(), turn.cos());
        let half = ((arena.radius + MARGIN).max(SHORTEST).powi(2) - aside.powi(2)).sqrt();
        let speed = SPEED * haste as f32;
        Self {
            x: arena.center.0 - ux * half + uy * aside,
            y: arena.center.1 - uy * half - ux * aside,
            vx: ux * speed,
            vy: uy * speed,
            lasts: f64::from(2.0 * half / speed) * 1000.0,
        }
    }

    pub fn lasts(&self) -> f64 {
        self.lasts
    }

    pub fn flight(&self, since: f64) -> Flight {
        Flight {
            x: self.x,
            y: self.y,
            height: HEIGHT,
            vx: self.vx,
            vy: self.vy,
            since,
            until: since + self.lasts,
        }
    }
}

/// Пассажир самолёта. Время движения чуть в прошлом, чтобы не спорить с тем, что пришлёт браузер.
pub fn passenger(flight: &Flight, now: f64, at: f64) -> Motion {
    let seconds = ((now.clamp(flight.since, flight.until) - flight.since) / 1000.0) as f32;
    Motion {
        at,
        mode: Mode::Plane,
        stance: Stance::Stand,
        weapon: Weapon::Empty,
        x: flight.x + flight.vx * seconds,
        y: flight.y + flight.vy * seconds,
        height: flight.height,
        yaw: Angle(flight.vx.atan2(flight.vy)),
        pitch: Angle(0.0),
        vx: flight.vx,
        vy: flight.vy,
        spin: 0.0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::arenas::ARENAS;

    #[test]
    fn plane_crosses_the_circle_and_leaves_time_to_jump() {
        for seed in 0..200 {
            // Arrange
            let arena = &ARENAS[seed as usize % ARENAS.len()];
            let edge = (arena.radius + MARGIN).max(SHORTEST);

            // Act
            let flight = Route::new(arena, 1.0, &mut Dice::new(seed)).flight(5000.0);
            let away = |now| {
                let place = passenger(&flight, now, 0.0);
                (place.x - arena.center.0).hypot(place.y - arena.center.1)
            };
            let lasts = flight.until - flight.since;

            // Assert
            assert!((18_000.0..=30_100.0).contains(&lasts), "{lasts}");
            assert!((away(0.0) - edge).abs() < 0.5 && (away(1e9) - edge).abs() < 0.5);
            assert!(away(flight.since + lasts / 2.0) <= arena.radius * ASIDE + 0.5);
            assert!((flight.vx.hypot(flight.vy) - SPEED).abs() < 0.01);
        }
    }
}
