//! Car occupants, owned by a single Room task. Seat 0 is the vehicle owner.
//! Only the owner's normal (already accepted) motion moves the vehicle.
use std::collections::BTreeMap;

use crate::protocol::{Mode, Motion, Occupant, PlayerId, Seat, Seats};
use crate::world::World;

#[derive(Default)]
pub(crate) struct Cabins(BTreeMap<PlayerId, Occupant>);

use race_core::cabin::{MODELS, available, offset};

fn seated(car: &Motion, row: &Occupant, rider: &Motion) -> Motion {
    let [dx, dy, height] = offset(row.model, row.seat, car.yaw.0).unwrap();
    Motion {
        mode: Mode::Walk,
        x: car.x + dx,
        y: car.y + dy,
        height: car.height + height,
        vx: car.vx + dy * car.spin,
        vy: car.vy - dx * car.spin,
        yaw: car.yaw,
        spin: car.spin,
        ..rider.clone()
    }
}

impl Cabins {
    pub fn passenger(&self, id: PlayerId) -> bool {
        self.0.get(&id).is_some_and(|r| r.driver != id)
    }

    pub fn release(&mut self, id: PlayerId) {
        self.0.retain(|&p, r| p != id && r.driver != id);
    }

    pub fn request(&mut self, id: PlayerId, cmd: Seat, world: &World) -> bool {
        let Seat { driver, seat, model } = cmd;
        if seat == 255 {
            if self.passenger(id) {
                let owner = self.0[&id].driver;
                if owner != driver
                    || world
                        .motion(owner)
                        .is_some_and(|m| m.mode == Mode::Car && m.vx.hypot(m.vy) > 1.5)
                {
                    return false;
                }
                self.release(id);
            }
            return true;
        }
        let Some(car) = world.motion(driver).filter(|m| m.mode == Mode::Car) else {
            return false;
        };
        if seat == 0 {
            if driver != id || self.passenger(id) || model as usize >= MODELS.len() {
                return false;
            }
            if self.0.get(&id).is_some_and(|r| r.model != model)
                && self.0.values().any(|r| r.driver == id && r.seat != 0)
            {
                return false;
            }
        } else {
            let Some(owner) = self.0.get(&driver) else { return false };
            if owner.model != model
                || !available(
                    self.0.values().map(|r| (r.id.into(), r.driver.into(), r.seat)),
                    id.into(),
                    driver.into(),
                    model,
                    seat,
                )
            {
                return false;
            }
            if let Some(old) = self.0.get(&id) {
                if old.driver != driver || old.seat == 0 {
                    return false;
                }
            } else {
                let Some(me) = world.motion(id) else { return false };
                if me.mode != Mode::Walk
                    || (me.x - car.x).hypot(me.y - car.y) > 3.8
                    || (me.height - car.height).abs() > 1.6
                    || car.vx.hypot(car.vy) > 1.5
                {
                    return false;
                }
            }
        }
        self.0.insert(
            id,
            Occupant {
                id,
                driver,
                seat,
                model,
            },
        );
        true
    }

    pub fn follow(&mut self, scenario: &dyn crate::scenario::Scenario, now: f64) -> Vec<(PlayerId, Motion)> {
        let world = scenario.world();
        self.0.retain(|_, r| {
            scenario.driver_allowed(r.driver)
                && world.motion(r.driver).is_some_and(|m| m.mode == Mode::Car)
                && (r.seat == 0 || scenario.rider_allowed(r.id, now))
        });
        self.0
            .values()
            .filter(|r| r.seat != 0)
            .filter_map(|r| {
                Some((
                    r.id,
                    Motion {
                        at: now,
                        ..seated(world.motion(r.driver)?, r, world.motion(r.id)?)
                    },
                ))
            })
            .collect()
    }

    pub fn nearby(&self, id: PlayerId, visible: &[crate::protocol::Neighbor]) -> Seats {
        let driver = self.0.get(&id).map_or(id, |r| r.driver);
        Seats {
            rows: self
                .0
                .values()
                .filter(|r| r.driver == driver || visible.iter().any(|n| n.id == r.driver || n.id == r.id))
                .cloned()
                .collect(),
        }
    }
}

#[cfg(test)]
mod tests {
    use race_core::cabin::{COUNT, MODELS, intersect, offset};

    #[test]
    fn crew_model_clearances_and_rotation() {
        for model in 0..MODELS.len() as u8 {
            for seat in 0..COUNT {
                for other in 0..COUNT {
                    assert_eq!(intersect(model, seat, other), seat == other);
                }
                let [x, y, z] = offset(model, seat, 0.).unwrap();
                let [a, b, c] = offset(model, seat, std::f32::consts::FRAC_PI_2).unwrap();
                assert!((a - y).abs() < 0.00001 && (b + x).abs() < 0.00001 && z == c);
            }
            assert!(offset(model, COUNT, 0.).is_none());
        }
    }
}
