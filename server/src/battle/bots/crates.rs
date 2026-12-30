use std::collections::HashMap;

use crate::battle::bots::field::Field;
use crate::battle::bots::point::Point;
use crate::protocol::{Pack, Stock, Weapon};

/// Ящик боя, до которого можно дойти.
pub struct Crate {
    pub number: u16,
    pub place: Point,
    pub pack: Pack,
}

impl Crate {
    pub fn has_gun(&self) -> bool {
        !self.pack.weapons.is_empty()
    }
}

pub struct Crates(Vec<Crate>);

impl Crates {
    pub fn new(field: &Field, stocks: &[Stock]) -> Self {
        let places = field.crates.iter().map(|spot| ((spot.column, spot.row), spot.place));
        let places = HashMap::<_, _>::from_iter(places);
        let known = stocks.iter().filter_map(|stock| {
            Some(Crate {
                number: stock.number,
                place: *places.get(&(stock.cell.column, stock.cell.row))?,
                pack: stock.pack.clone(),
            })
        });
        Self(known.collect())
    }

    pub fn find(&self, number: u16) -> Option<&Crate> {
        self.0.iter().find(|one| one.number == number)
    }

    /// В которых ещё что-то есть.
    pub fn full(&self) -> impl Iterator<Item = &Crate> {
        self.0.iter().filter(|one| !one.pack.is_empty())
    }

    /// Эти вещи из ящика забрали, а left оставили взамен.
    pub fn take(&mut self, number: u16, got: &Pack, left: Weapon) {
        if let Some(Crate { pack, .. }) = self.0.iter_mut().find(|one| one.number == number) {
            pack.weapons.retain(|weapon| !got.weapons.contains(weapon));
            pack.modules.retain(|module| !got.modules.contains(module));
            pack.kits -= got.kits.min(pack.kits);
            if left != Weapon::Empty && !pack.weapons.contains(&left) {
                pack.weapons.push(left);
            }
        }
    }
}
