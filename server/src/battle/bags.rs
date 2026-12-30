use crate::protocol::{Bag, Motion, Pack, Weapon};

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

/// Рюкзаки погибших. Каждая вещь достаётся первому, кто её взял.
#[derive(Default)]
pub struct Bags(Vec<Bag>);

impl Bags {
    /// Пустой рюкзак не остаётся.
    pub fn drop(&mut self, pack: Pack, motion: &Motion) -> Option<Bag> {
        if pack.is_empty() {
            return None;
        }
        let bag = Bag {
            number: self.0.len() as u16 + 1,
            pack,
            x: motion.x,
            y: motion.y,
            height: motion.height,
        };
        self.0.push(bag.clone());
        Some(bag)
    }

    /// Что из желаемого досталось. Издалека не достаётся ничего.
    pub fn lift(&mut self, number: u16, want: &Pack, (x, y): (f32, f32)) -> Pack {
        let near = |bag: &&mut Bag| bag.number == number && (bag.x - x).hypot(bag.y - y) <= REACH;
        let bag = self.0.iter_mut().find(near);
        bag.map_or_else(Pack::default, |bag| bag.pack.give(want))
    }
}
