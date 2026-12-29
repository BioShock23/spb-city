use crate::arenas::{ARENAS, Arena, Kind};
use crate::random::Dice;

/// Через бой тесное место, между ними по очереди центр и районы.
const TURNS: [Kind; 4] = [Kind::Center, Kind::Tight, Kind::District, Kind::Tight];

/// Где пройдёт следующий бой: место не повторяется, пока не сыграны все такие же.
pub struct Tour {
    dice: Dice,
    turn: usize,
    waiting: Vec<&'static Arena>,
    recent: [&'static str; 2],
}

impl Tour {
    pub fn new(seed: u64) -> Self {
        Self {
            dice: Dice::new(seed),
            turn: 0,
            waiting: Vec::new(),
            recent: [""; 2],
        }
    }

    pub fn choose(&mut self) -> &'static Arena {
        let kind = TURNS[self.turn % TURNS.len()];
        self.turn += 1;
        if !self.waiting.iter().any(|arena| arena.kind == kind) {
            self.waiting.extend(ARENAS.iter().filter(|arena| arena.kind == kind));
        }
        let suits = |arena: &&Arena| arena.kind == kind && !self.recent.contains(&arena.name);
        let options = Vec::from_iter((0..self.waiting.len()).filter(|&index| suits(&self.waiting[index])));
        let arena = self.waiting.swap_remove(self.dice.pick(&options));
        self.recent = [self.recent[1], arena.name];
        arena
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeSet;

    use super::*;

    #[test]
    fn tight_places_come_every_other_battle_and_all_places_are_visited() {
        for seed in 0..50 {
            // Arrange
            let mut tour = Tour::new(seed);

            // Act
            let places = Vec::from_iter((0..32).map(|_| tour.choose()));

            // Assert
            assert!(places.iter().skip(1).step_by(2).all(|arena| arena.kind == Kind::Tight));
            assert!(
                places
                    .windows(3)
                    .all(|three| three[0].name != three[1].name && three[0].name != three[2].name)
            );
            let names = BTreeSet::from_iter(places.iter().map(|arena| arena.name));
            assert_eq!(names.len(), ARENAS.len(), "{seed}");
        }
    }
}
