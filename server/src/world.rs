use std::collections::BTreeMap;

use crate::protocol::{Dot, Motion, Neighbor, Person, PlayerId};

const NAME_LENGTH: usize = 20;
const CITY_RADIUS: f32 = 100_000.0;
const TOP_SPEED: f32 = 1000.0;
const OLDEST: f64 = 1000.0;

#[derive(Debug, Clone, Copy)]
pub struct Limits {
    pub players: usize,
    pub neighbors: usize,
    pub sight: f32,
}

struct Player {
    name: String,
    motion: Option<Motion>,
}

pub struct World {
    limits: Limits,
    players: BTreeMap<PlayerId, Player>,
    last: PlayerId,
}

impl World {
    pub fn new(limits: Limits) -> Self {
        Self {
            limits,
            players: BTreeMap::new(),
            last: 0,
        }
    }

    pub fn count(&self) -> usize {
        self.players.len()
    }

    pub fn join(&mut self, name: &str) -> Option<Person> {
        if self.players.len() >= self.limits.players {
            return None;
        }
        let id = self.free_id()?;
        self.last = id;
        let name = tidy(name).unwrap_or_else(|| format!("Игрок {id}"));
        self.players.insert(
            id,
            Player {
                name: name.clone(),
                motion: None,
            },
        );
        Some(Person { id, name })
    }

    pub fn leave(&mut self, id: PlayerId) -> bool {
        self.players.remove(&id).is_some()
    }

    pub fn travel(&mut self, id: PlayerId, motion: Motion, now: f64) -> bool {
        let Some(player) = self.players.get_mut(&id) else {
            return false;
        };
        if !believable(&motion) {
            return false;
        }
        let at = motion.at.clamp(now - OLDEST, now);
        if player.motion.as_ref().is_some_and(|known| known.at > at) {
            return false;
        }
        player.motion = Some(Motion { at, ..motion });
        true
    }

    pub fn people(&self) -> Vec<Person> {
        self.players
            .iter()
            .map(|(&id, player)| Person {
                id,
                name: player.name.clone(),
            })
            .collect()
    }

    pub fn neighbors(&self, id: PlayerId) -> Vec<Neighbor> {
        let Some(own) = self.players.get(&id).and_then(|player| player.motion.as_ref()) else {
            return Vec::new();
        };
        let mut near: Vec<_> = self
            .moving()
            .filter(|&(other, _)| other != id)
            .map(|(other, motion)| ((motion.x - own.x).hypot(motion.y - own.y), other, motion))
            .filter(|&(distance, ..)| distance <= self.limits.sight)
            .collect();
        near.sort_by(|a, b| a.0.total_cmp(&b.0));
        near.truncate(self.limits.neighbors);
        near.into_iter()
            .map(|(_, id, motion)| Neighbor {
                id,
                motion: motion.clone(),
            })
            .collect()
    }

    pub fn dots(&self) -> Vec<Dot> {
        self.moving()
            .map(|(id, motion)| Dot {
                id,
                mode: motion.mode,
                x: motion.x,
                y: motion.y,
            })
            .collect()
    }

    fn moving(&self) -> impl Iterator<Item = (PlayerId, &Motion)> {
        self.players
            .iter()
            .filter_map(|(&id, player)| Some((id, player.motion.as_ref()?)))
    }

    fn free_id(&self) -> Option<PlayerId> {
        let after = (self.last..PlayerId::MAX).map(|id| id + 1);
        after.chain(1..=self.last).find(|id| !self.players.contains_key(id))
    }
}

fn believable(motion: &Motion) -> bool {
    let Motion {
        at,
        x,
        y,
        height,
        vx,
        vy,
        spin,
        ..
    } = motion;
    at.is_finite()
        && [x, y, height].iter().all(|place| place.abs() <= CITY_RADIUS)
        && [vx, vy, spin].iter().all(|speed| speed.abs() <= TOP_SPEED)
}

fn tidy(name: &str) -> Option<String> {
    let hidden = |letter: char| {
        letter.is_control()
            || matches!(letter, '\u{200e}'..='\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}')
    };
    let visible: String = name
        .chars()
        .filter(|&letter| letter.is_whitespace() || !hidden(letter))
        .collect();
    let words = Vec::from_iter(visible.split_whitespace()).join(" ");
    let short: String = words.chars().take(NAME_LENGTH).collect();
    let short = short.trim_end();
    (!short.is_empty()).then(|| short.to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::protocol::Mode;
    use crate::wire::Angle;

    const LIMITS: Limits = Limits {
        players: 4,
        neighbors: 2,
        sight: 100.0,
    };

    fn motion(x: f32, y: f32, at: f64) -> Motion {
        let still = Angle(0.0);
        Motion {
            at,
            mode: Mode::Walk,
            look: 0,
            x,
            y,
            height: 0.0,
            yaw: still,
            pitch: still,
            roll: still,
            steer: still,
            vx: 0.0,
            vy: 0.0,
            spin: 0.0,
        }
    }

    fn world_at(places: &[f32]) -> World {
        let mut world = World::new(LIMITS);
        for &x in places {
            let id = world.join("").unwrap().id;
            assert!(world.travel(id, motion(x, 0.0, 0.0), 0.0));
        }
        world
    }

    fn ids(neighbors: &[Neighbor]) -> Vec<PlayerId> {
        neighbors.iter().map(|neighbor| neighbor.id).collect()
    }

    #[test]
    fn neighbors_are_nearest_first_without_self_and_far() {
        let world = world_at(&[0.0, 90.0, 10.0, 101.0]);
        assert_eq!(ids(&world.neighbors(1)), [3, 2]);
        assert_eq!(ids(&world.neighbors(4)), [2, 3]);
    }

    #[test]
    fn neighbors_are_cut_to_the_limit() {
        let world = world_at(&[0.0, 30.0, 20.0, 10.0]);
        assert_eq!(ids(&world.neighbors(1)), [4, 3]);
    }

    #[test]
    fn player_without_place_is_invisible_and_sees_nobody() {
        let mut world = world_at(&[0.0]);
        let id = world.join("Новый").unwrap().id;
        assert!(world.neighbors(id).is_empty() && world.neighbors(1).is_empty());
        assert_eq!(world.dots().len(), 1);
        assert_eq!(world.people().len(), 2);
    }

    #[test]
    fn full_world_refuses_until_someone_leaves() {
        let mut world = world_at(&[0.0; 4]);
        assert!(world.join("Пятый").is_none());
        assert!(world.leave(2));
        assert!(!world.leave(2));
        assert_eq!(world.join("Пятый").unwrap().id, 5);
    }

    #[test]
    fn ids_go_round_and_skip_the_busy_ones() {
        let mut world = world_at(&[0.0, 0.0]);
        world.last = PlayerId::MAX;
        assert_eq!(world.join("").unwrap().id, 3);
    }

    #[test]
    fn impossible_motion_is_ignored() {
        let mut world = world_at(&[5.0]);
        for wrong in [
            motion(f32::NAN, 0.0, 1.0),
            motion(1e9, 0.0, 1.0),
            motion(0.0, 0.0, f64::NAN),
        ] {
            assert!(!world.travel(1, wrong, 1.0));
        }
        assert!(!world.travel(77, motion(0.0, 0.0, 1.0), 1.0));
        assert_eq!(world.dots()[0].x, 5.0);
    }

    #[test]
    fn moment_of_motion_stays_near_the_server_clock_and_never_goes_back() {
        let mut world = world_at(&[0.0]);
        let mut moment = |at, now| {
            let taken = world.travel(1, motion(0.0, 0.0, at), now);
            (taken, world.players[&1].motion.as_ref().unwrap().at)
        };
        assert_eq!(moment(9000.0, 5000.0), (true, 5000.0));
        assert_eq!(moment(4500.0, 5050.0), (false, 5000.0));
        assert_eq!(moment(0.0, 8000.0), (true, 7000.0));
    }

    #[test]
    fn names_are_tidied() {
        let mut world = World::new(LIMITS);
        assert_eq!(world.join("  Вася \n  Пупкин\u{202e}\0 ").unwrap().name, "Вася Пупкин");
        assert_eq!(world.join(&"щ".repeat(90)).unwrap().name, "щ".repeat(20));
        assert_eq!(world.join(" \u{202e} ").unwrap().name, "Игрок 3");
    }
}
