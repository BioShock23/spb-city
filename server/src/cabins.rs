//! Seat zero grants control. When it is empty, the former driver remains the
//! stationary network anchor until a passenger claims the wheel or everyone exits.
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
        self.0.get(&id).is_some_and(|r| r.seat != 0)
    }

    pub fn handoff(
        &mut self,
        next: PlayerId,
        cmd: Seat,
        scenario: &mut dyn crate::scenario::Scenario,
        now: f64,
    ) -> bool {
        let owner = cmd.driver;
        let Some(anchor) = self.0.get(&owner) else { return false };
        if cmd.seat != 0
            || owner == next
            || anchor.driver != owner
            || anchor.seat == 0
            || anchor.model != cmd.model
            || !scenario.driver_allowed(owner)
            || !scenario.rider_allowed(next, now)
            || !self.0.get(&next).is_some_and(|p| p.driver == owner && p.seat != 0)
            || self.0.values().any(|p| p.driver == owner && p.seat == 0)
        {
            return false;
        }
        let Some(mut car) = scenario.world().motion(owner).cloned() else {
            return false;
        };
        if car.mode != Mode::Car || car.vx.hypot(car.vy) > 1.5 || !scenario.pass_wheel(owner, next) {
            return false;
        }
        car.at = now;
        car.vx = 0.;
        car.vy = 0.;
        car.spin = 0.;
        let old_owner = seated(&car, anchor, &car);
        for row in self.0.values_mut().filter(|row| row.driver == owner) {
            row.driver = next;
            if row.id == next {
                row.seat = 0;
            }
        }
        scenario.place_rider(owner, old_owner, now);
        scenario.place_rider(next, car, now);
        true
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
        if id == driver
            && self
                .0
                .get(&id)
                .is_some_and(|r| r.driver != id || (r.seat != seat && car.vx.hypot(car.vy) > 1.5))
        {
            return false;
        }
        if seat == 0 {
            if driver != id || model as usize >= MODELS.len() {
                return false;
            }
            if self.0.get(&id).is_some_and(|r| r.model != model)
                && self.0.values().any(|r| r.driver == id && r.seat != 0)
            {
                return false;
            }
        } else {
            let Some(owner) = self.0.get(&driver) else { return false };
            if owner.driver != driver
                || owner.model != model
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
                if old.driver != driver {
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
                && (r.id == r.driver || scenario.rider_allowed(r.id, now))
        });
        self.0
            .values()
            .filter(|r| r.seat != 0)
            .filter_map(|r| {
                if r.driver == r.id {
                    return Some((
                        r.id,
                        Motion {
                            at: now,
                            vx: 0.,
                            vy: 0.,
                            spin: 0.,
                            ..world.motion(r.id)?.clone()
                        },
                    ));
                }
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
