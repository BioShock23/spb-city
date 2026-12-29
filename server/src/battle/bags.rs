use crate::protocol::{Bag, Motion, PlayerId, Weapon};

const REACH: f32 = 6.0;

/// Оружие погибших. Достаётся первому, кто поднял.
#[derive(Default)]
pub struct Bags(Vec<Bag>);

impl Bags {
    pub fn drop(&mut self, weapon: Weapon, motion: &Motion) -> Bag {
        let bag = Bag {
            number: self.0.len() as u16 + 1,
            weapon,
            x: motion.x,
            y: motion.y,
            height: motion.height,
            by: 0,
        };
        self.0.push(bag.clone());
        bag
    }

    pub fn find(&self, number: u16) -> Option<&Bag> {
        self.0.iter().find(|bag| bag.number == number)
    }

    pub fn lift(&mut self, id: PlayerId, number: u16, (x, y): (f32, f32)) -> Option<Bag> {
        let near = |bag: &&mut Bag| bag.number == number && bag.by == 0 && (bag.x - x).hypot(bag.y - y) <= REACH;
        let bag = self.0.iter_mut().find(near)?;
        bag.by = id;
        Some(bag.clone())
    }
}
