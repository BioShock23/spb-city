use std::collections::BTreeMap;

use crate::protocol::{PlayerId, Take, Taken};

/// Клетки те же, что в браузере: src/weapon/crates/grid.js.
const CELL: f32 = 90.0;
const ORIGIN: f32 = 2000.0;
const REACH: f32 = 10.0;
const EMPTY: f64 = 180_000.0;

/// Кто какой ящик открыл. Где ящики стоят и что в них, браузеры знают сами.
#[derive(Default)]
pub struct Crates(BTreeMap<(u16, u16), Taken>);

impl Crates {
    /// Ошибка значит, что ящик уже открыт, и говорит кем.
    pub fn take(&mut self, id: PlayerId, cell: &Take, now: f64) -> Result<Taken, Taken> {
        self.0.retain(|_, taken| taken.until > now);
        let place = (cell.column, cell.row);
        if let Some(taken) = self.0.get(&place) {
            return Err(taken.clone());
        }
        let taken = Taken {
            column: cell.column,
            row: cell.row,
            by: id,
            until: now + EMPTY,
        };
        self.0.insert(place, taken.clone());
        Ok(taken)
    }

    pub fn taken(&self, now: f64) -> Vec<Taken> {
        self.0.values().filter(|taken| taken.until > now).cloned().collect()
    }
}

pub fn is_near(cell: &Take, x: f32, y: f32) -> bool {
    let near = |place: f32, index: u16| {
        let start = (f32::from(index) - ORIGIN) * CELL;
        (start - REACH..=start + CELL + REACH).contains(&place)
    };
    near(x, cell.column) && near(y, cell.row)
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
            assert_eq!(is_near(&CRATE, x, y), near, "{x} {y}");
        }
    }
}
