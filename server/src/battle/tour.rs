use std::collections::VecDeque;

use crate::arenas::{ARENAS, Arena, Kind};
use crate::random::Dice;

/// Сколько других боёв пройдёт, прежде чем место сможет выпасть снова.
const REST: usize = 8;
/// Во сколько раз тесное место выпадает чаще остальных.
const TIGHT_SHARE: usize = 2;

/// Где пройдёт следующий бой: случайно, но не там, где играли недавно.
pub struct Tour {
    dice: Dice,
    recent: VecDeque<&'static str>,
}

impl Tour {
    pub fn new(seed: u64) -> Self {
        Self {
            dice: Dice::new(seed),
            recent: VecDeque::new(),
        }
    }

    pub fn choose(&mut self) -> &'static Arena {
        let rested = ARENAS.iter().filter(|arena| !self.recent.contains(&arena.name));
        let shares = rested.flat_map(|arena| {
            let share = if arena.kind == Kind::Tight { TIGHT_SHARE } else { 1 };
            std::iter::repeat_n(arena, share)
        });
        let arena = self.dice.pick(&Vec::from_iter(shares));
        self.recent.push_back(arena.name);
        if self.recent.len() > REST {
            self.recent.pop_front();
        }
        arena
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeSet;

    use super::*;

    #[test]
    fn place_does_not_repeat_until_others_are_played() {
        for seed in 0..50 {
            // Arrange
            let mut tour = Tour::new(seed);

            // Act
            let names = Vec::from_iter((0..200).map(|_| tour.choose().name));

            // Assert
            let differ = |near: &[&str]| BTreeSet::from_iter(near).len() == near.len();
            assert!(names.windows(REST + 1).all(differ), "{seed}");
            assert_eq!(BTreeSet::from_iter(&names).len(), ARENAS.len(), "{seed}");
        }
    }

    #[test]
    fn first_battle_may_be_anywhere() {
        // Act
        let first = BTreeSet::from_iter((0..1000).map(|seed| Tour::new(seed).choose().name));

        // Assert
        assert_eq!(first.len(), ARENAS.len());
    }
}
