use std::f32::consts::TAU;

use crate::arenas::{Arena, Kind};
use crate::protocol::{Circle, Zone};
use crate::random::Dice;

/// Для такого радиуса написаны круги ниже, у места поменьше они меньше во столько же раз.
const RADIUS: f32 = 600.0;
/// В маленьком месте до середины близко, поэтому и сжимается оно быстрее.
const TIGHT_PACE: f64 = 1.5;
/// Конечная точка не дальше этой доли начального радиуса от центра.
const HEART: f32 = 0.6;
const TRIES: usize = 200;

struct Stage {
    wait: f64,
    shrink: f64,
    radius: f32,
    harm: u8,
}

const STAGES: [Stage; 5] = [
    Stage::new(75.0, 50.0, 350.0, 1),
    Stage::new(45.0, 40.0, 190.0, 3),
    Stage::new(35.0, 30.0, 90.0, 5),
    Stage::new(25.0, 25.0, 35.0, 8),
    Stage::new(15.0, 30.0, 0.0, 12),
];

impl Stage {
    const fn new(wait: f64, shrink: f64, radius: f32, harm: u8) -> Self {
        Self {
            wait,
            shrink,
            radius,
            harm,
        }
    }
}

/// Все круги боя, выбранные заранее. Каждый следующий целиком внутри предыдущего.
pub struct Ring {
    circles: Vec<Circle>,
    pace: f64,
}

impl Ring {
    pub fn new(arena: &Arena, pace: f64, dice: &mut Dice) -> Self {
        let Arena {
            center, radius, spots, ..
        } = *arena;
        let pace = if arena.kind == Kind::Tight {
            pace * TIGHT_PACE
        } else {
            pace
        };
        let near = |&(x, y): &(f32, f32)| (x - center.0).hypot(y - center.1) <= radius * HEART;
        let near = Vec::from_iter(spots.iter().copied().filter(near));
        let last = if near.is_empty() { center } else { dice.pick(&near) };
        let mut circles = vec![Circle {
            x: center.0,
            y: center.1,
            radius,
        }];
        for stage in &STAGES {
            circles.push(next_circle(
                &circles[circles.len() - 1],
                stage.radius * radius / RADIUS,
                last,
                dice,
            ));
        }
        Self { circles, pace }
    }

    /// Круг до начала перестрелки: стоит на месте и никому не вредит.
    pub fn calm(&self, until: f64) -> Zone {
        Zone {
            stage: 0,
            from: self.circles[0].clone(),
            to: self.circles[0].clone(),
            since: until,
            until,
            harm: 0,
        }
    }

    pub fn zone(&self, opened: f64, now: f64) -> Zone {
        let zones = self.zones(opened);
        let last = zones[zones.len() - 1].clone();
        zones.into_iter().find(|zone| zone.until > now).unwrap_or(last)
    }

    pub fn closes(&self, opened: f64) -> f64 {
        opened + self.last_ms()
    }

    fn last_ms(&self) -> f64 {
        STAGES.iter().map(|stage| self.ms(stage.wait + stage.shrink)).sum()
    }

    fn zones(&self, opened: f64) -> Vec<Zone> {
        let mut from = opened;
        let zones = STAGES.iter().enumerate().map(|(index, stage)| {
            let since = from + self.ms(stage.wait);
            let until = since + self.ms(stage.shrink);
            from = until;
            Zone {
                stage: index as u8 + 1,
                from: self.circles[index].clone(),
                to: self.circles[index + 1].clone(),
                since,
                until,
                harm: stage.harm,
            }
        });
        zones.collect()
    }

    fn ms(&self, seconds: f64) -> f64 {
        seconds * 1000.0 / self.pace
    }
}

/// Любой круг внутри прежнего, в который попадает конечная точка: она может оказаться и у самого края.
fn next_circle(outer: &Circle, radius: f32, last: (f32, f32), dice: &mut Dice) -> Circle {
    if radius == 0.0 {
        let (x, y) = last;
        return Circle { x, y, radius };
    }
    let free = outer.radius - radius;
    let guess = (0..TRIES).find_map(|_| {
        let (turn, away) = (dice.between(0.0, TAU), free.min(radius) * dice.share().sqrt());
        let around = if free < radius { (outer.x, outer.y) } else { last };
        let (x, y) = (around.0 + turn.sin() * away, around.1 + turn.cos() * away);
        let inside = (x - outer.x).hypot(y - outer.y) <= free && (x - last.0).hypot(y - last.1) <= radius;
        inside.then_some(Circle { x, y, radius })
    });
    guess.unwrap_or_else(|| {
        let share = free / outer.radius;
        Circle {
            x: outer.x + (last.0 - outer.x) * share,
            y: outer.y + (last.1 - outer.y) * share,
            radius,
        }
    })
}

/// Круг, каким он виден сейчас. Так же считает браузер: src/battle/round.ts.
pub fn circle_at(zone: &Zone, now: f64) -> Circle {
    let share = if zone.until > zone.since {
        ((now - zone.since) / (zone.until - zone.since)).clamp(0.0, 1.0) as f32
    } else {
        f32::from(now >= zone.since)
    };
    let mix = |from: f32, to: f32| from + (to - from) * share;
    Circle {
        x: mix(zone.from.x, zone.to.x),
        y: mix(zone.from.y, zone.to.y),
        radius: mix(zone.from.radius, zone.to.radius),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::arenas::ARENAS;

    const FIELD: Arena = Arena {
        name: "Поле",
        kind: Kind::Center,
        field: &[],
        center: (0.0, 0.0),
        radius: 600.0,
        spots: &[(100.0, 0.0)],
        cars: &[],
        scooters: &[],
    };

    fn away(a: &Circle, b: &Circle) -> f32 {
        (a.x - b.x).hypot(a.y - b.y)
    }

    #[test]
    fn every_circle_lies_in_the_previous_one_and_holds_the_last_point() {
        for seed in 0..400 {
            let arena = &ARENAS[seed as usize % ARENAS.len()];
            let ring = Ring::new(arena, 1.0, &mut Dice::new(seed));
            let last = &ring.circles[STAGES.len()];
            assert!(arena.spots.contains(&(last.x, last.y)));
            assert!(away(last, &ring.circles[0]) <= arena.radius * HEART);
            for pair in ring.circles.windows(2) {
                assert!(
                    away(&pair[0], &pair[1]) <= pair[0].radius - pair[1].radius + 0.01,
                    "{seed}"
                );
                assert!(away(&pair[1], last) <= pair[1].radius + 0.01, "{seed}");
            }
        }
    }

    #[test]
    fn centers_do_not_give_the_last_point_away() {
        // Arrange
        let arena = &ARENAS[0];
        let rings = (0..400).map(|seed| Ring::new(arena, 1.0, &mut Dice::new(seed)));

        // Act
        let shares = rings.map(|ring| away(&ring.circles[2], &ring.circles[5]) / ring.circles[2].radius);
        let mean = shares.sum::<f32>() / 400.0;

        // Assert
        assert!((0.6..0.8).contains(&mean), "{mean}");
    }

    #[test]
    fn stages_wait_then_shrink_and_pace_makes_them_shorter() {
        // Arrange
        let ring = |pace| Ring::new(&FIELD, pace, &mut Dice::new(1));

        // Act
        let stages =
            [0.0, 124_999.0, 125_000.0, 1e9].map(|now| (ring(1.0).zone(0.0, now).stage, ring(1.0).zone(0.0, now).harm));
        let quick = ring(10.0).zone(1000.0, 1000.0);

        // Assert
        assert_eq!(stages, [(1, 1), (1, 1), (2, 3), (5, 12)]);
        assert_eq!((quick.since, quick.until), (8500.0, 13500.0));
        assert_eq!(ring(1.0).closes(0.0), 370_000.0);
    }

    #[test]
    fn tight_place_has_smaller_and_quicker_circles() {
        // Arrange
        let yard = Arena {
            kind: Kind::Tight,
            radius: 200.0,
            spots: &[(30.0, 0.0)],
            ..FIELD
        };

        // Act
        let ring = Ring::new(&yard, 1.0, &mut Dice::new(1));
        let zone = ring.zone(0.0, 0.0);

        // Assert
        assert_eq!((zone.from.radius, zone.to.radius.round()), (200.0, 117.0));
        assert_eq!((zone.since, ring.closes(0.0).round()), (50_000.0, 246_667.0));
    }

    #[test]
    fn circle_moves_only_while_it_shrinks() {
        // Arrange
        let ring = Ring::new(&FIELD, 1.0, &mut Dice::new(1));
        let zone = ring.zone(0.0, 0.0);

        // Act
        let radii = [0.0, 75_000.0, 100_000.0, 125_000.0].map(|now| circle_at(&zone, now).radius);

        // Assert
        assert_eq!(radii, [600.0, 600.0, 475.0, 350.0]);
    }
}
