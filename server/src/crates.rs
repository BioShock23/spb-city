use std::collections::BTreeMap;

use crate::protocol::{PlayerId, Take, Taken};

/// Клетки те же, что в браузере: src/weapon/crates/grid.ts.
const TOWN_CELL: f32 = 90.0;
pub const BATTLE_CELL: f32 = 50.0;
const ORIGIN: f32 = 2000.0;
const REACH: f32 = 10.0;
const EMPTY: f64 = 180_000.0;

pub fn cell_at(x: f32, y: f32, size: f32) -> Take {
    let index = |place: f32| ((place / size).floor() + ORIGIN) as u16;
    Take {
        column: index(x),
        row: index(y),
    }
}

pub fn middle_of(cell: &Take, size: f32) -> (f32, f32) {
    let middle = |index: u16| (f32::from(index) - ORIGIN + 0.5) * size;
    (middle(cell.column), middle(cell.row))
}

/// Стоит ли игрок в клетке или у её края.
pub fn is_near(cell: &Take, size: f32, (x, y): (f32, f32)) -> bool {
    let (middle_x, middle_y) = middle_of(cell, size);
    let reach = size / 2.0 + REACH;
    (x - middle_x).abs() <= reach && (y - middle_y).abs() <= reach
}

/// Кто какой ящик города открыл. Где ящики стоят и что в них, браузеры знают сами.
#[derive(Default)]
pub struct Crates {
    taken: BTreeMap<(u16, u16), Taken>,
}

impl Crates {
    /// Ошибка значит, что ящик уже открыт, и говорит кем.
    pub fn take(&mut self, id: PlayerId, cell: &Take, now: f64) -> Result<Taken, Taken> {
        self.taken.retain(|_, taken| taken.until > now);
        let place = (cell.column, cell.row);
        if let Some(taken) = self.taken.get(&place) {
            return Err(taken.clone());
        }
        let taken = Taken {
            column: cell.column,
            row: cell.row,
            by: id,
            until: now + EMPTY,
        };
        self.taken.insert(place, taken.clone());
        Ok(taken)
    }

    pub fn taken(&self, now: f64) -> Vec<Taken> {
        self.taken.values().filter(|taken| taken.until > now).cloned().collect()
    }

    pub fn is_near(cell: &Take, place: (f32, f32)) -> bool {
        is_near(cell, TOWN_CELL, place)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const CRATE: Take = Take {
        column: 2001,
        row: 1999,
    };

    #[test]
    fn crate_goes_to_the_first_until_a_new_one_appears() {
        // Arrange
        let mut crates = Crates::default();

        // Act
        let mut owner = |id, now| {
            crates
                .take(id, &CRATE, now)
                .map(|taken| taken.by)
                .map_err(|taken| taken.by)
        };
        let owners = [owner(1, 0.0), owner(1, 1.0), owner(2, EMPTY - 1.0), owner(2, EMPTY)];

        // Assert
        assert_eq!(owners, [Ok(1), Err(1), Err(1), Ok(2)]);
    }

    #[test]
    fn newcomer_learns_only_about_empty_crates() {
        // Arrange
        let mut crates = Crates::default();

        // Act
        crates.take(1, &CRATE, 0.0).unwrap();

        // Assert
        assert_eq!(crates.taken(10.0).len(), 1);
        assert!(crates.taken(EMPTY).is_empty());
    }

    #[test]
    fn only_cell_around_the_player_is_near() {
        for (x, y, near) in [
            (100.0, -50.0, true),
            (85.0, 5.0, true),
            (70.0, -50.0, false),
            (100.0, 20.0, false),
        ] {
            assert_eq!(Crates::is_near(&CRATE, (x, y)), near, "{x} {y}");
        }
    }

    #[test]
    fn battle_cells_are_smaller() {
        assert!(is_near(&CRATE, BATTLE_CELL, (75.0, -25.0)));
        assert!(!is_near(&CRATE, BATTLE_CELL, (115.0, -25.0)));
    }

    #[test]
    fn middle_of_a_cell_is_in_that_cell() {
        for size in [TOWN_CELL, BATTLE_CELL] {
            let (x, y) = middle_of(&CRATE, size);
            assert_eq!(cell_at(x, y, size), CRATE);
        }
    }
}
