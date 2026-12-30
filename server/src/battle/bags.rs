use crate::crates::{BATTLE_CELL, is_near};
use crate::protocol::{Bag, Motion, Pack, Stock, Weapon};

const REACH: f32 = 6.0;
const WEAPONS: usize = 2;
const KITS: u8 = 3;

/// Забирает из have всё, что есть в want, и возвращает забранное.
fn pick<T: PartialEq + Copy>(have: &mut Vec<T>, want: &[T]) -> Vec<T> {
    let got = have.iter().copied().filter(|thing| want.contains(thing)).collect();
    have.retain(|thing| !want.contains(thing));
    got
}

fn unique<T: PartialEq + Copy>(things: &[T]) -> Vec<T> {
    let mut seen = Vec::new();
    for &thing in things {
        if !seen.contains(&thing) {
            seen.push(thing);
        }
    }
    seen
}

impl Pack {
    pub fn is_empty(&self) -> bool {
        self.weapons.is_empty() && self.kits == 0 && self.modules.is_empty()
    }

    /// Каждая вещь по одному разу и не больше, чем боец может унести.
    pub fn sorted(self) -> Self {
        let mut weapons = unique(&self.weapons);
        weapons.retain(|&weapon| weapon != Weapon::Empty);
        weapons.truncate(WEAPONS);
        Self {
            weapons,
            kits: self.kits.min(KITS),
            modules: unique(&self.modules),
        }
    }

    fn give(&mut self, want: &Self) -> Self {
        let kits = self.kits.min(want.kits);
        self.kits -= kits;
        Self {
            weapons: pick(&mut self.weapons, &want.weapons),
            kits,
            modules: pick(&mut self.modules, &want.modules),
        }
    }
}

/// Ящики и рюкзаки погибших. Каждая вещь достаётся первому, кто её взял.
pub struct Bags {
    crates: Vec<Stock>,
    dropped: Vec<Bag>,
}

impl Bags {
    pub fn new(crates: Vec<Stock>) -> Self {
        Self {
            crates,
            dropped: Vec::new(),
        }
    }

    pub fn crates(&self) -> Vec<Stock> {
        self.crates.clone()
    }

    /// Все рюкзаки погибших, и опустевшие тоже: так вернувшийся узнаёт, что вещи уже забрали.
    pub fn dropped(&self) -> Vec<Bag> {
        self.dropped.clone()
    }

    /// Пустой рюкзак не остаётся.
    pub fn drop(&mut self, pack: Pack, motion: &Motion) -> Option<Bag> {
        if pack.is_empty() {
            return None;
        }
        let bag = Bag {
            number: (self.crates.len() + self.dropped.len()) as u16 + 1,
            pack,
            x: motion.x,
            y: motion.y,
            height: motion.height,
        };
        self.dropped.push(bag.clone());
        Some(bag)
    }

    /// Что из желаемого досталось. Издалека не достаётся ничего.
    /// Если досталось оружие, на его место ложится left.
    pub fn lift(&mut self, number: u16, want: &Pack, left: Weapon, place: (f32, f32)) -> Pack {
        let crates = self.crates.iter_mut();
        let crates = crates.filter(|stock| stock.number == number && is_near(&stock.cell, BATTLE_CELL, place));
        let bags = self.dropped.iter_mut();
        let bags = bags.filter(|bag| bag.number == number && (bag.x - place.0).hypot(bag.y - place.1) <= REACH);
        let mut packs = crates.map(|stock| &mut stock.pack).chain(bags.map(|bag| &mut bag.pack));
        packs.next().map_or_else(Pack::default, |pack| {
            let got = pack.give(want);
            if !got.weapons.is_empty() && left != Weapon::Empty && !pack.weapons.contains(&left) {
                pack.weapons.push(left);
            }
            got
        })
    }
}
