use crate::battle::garage::Garage;
use crate::protocol::{Motion, Park, Parked, PlayerId, Scooter};
use crate::random::Dice;

/// Полный заряд в метрах. То же число у полосы заряда в браузере: src/battle/scooters/ride.ts.
const FULL: f32 = 600.0;
const LEAST: f32 = 0.6;
/// С таким остатком самокат уже не едет.
const SPENT: f32 = 10.0;
/// Длиннее за один раз не проехать: это игрока перенесло.
const LEAP: f32 = 60.0;

/// Общие самокаты. Стоянка у них как у машин, но заряд кончается и не возвращается.
pub struct Scooters {
    stand: Garage,
    /// Сколько метров проедет каждый, по порядку номеров.
    charges: Vec<f32>,
}

impl Scooters {
    pub fn new(places: &[(f32, f32, f32, f32)], dice: &mut Dice) -> Self {
        Self {
            stand: Garage::new(places),
            charges: places.iter().map(|_| dice.between(LEAST, 1.0) * FULL).collect(),
        }
    }

    pub fn all(&self) -> Vec<Scooter> {
        self.stand.all().into_iter().map(|place| self.charged(place)).collect()
    }

    pub fn find(&self, number: u8) -> Option<Scooter> {
        self.stand.find(number).cloned().map(|place| self.charged(place))
    }

    pub fn mount(&mut self, id: PlayerId, number: u8, place: (f32, f32)) -> Option<Scooter> {
        if self.find(number)?.charge < SPENT {
            return None;
        }
        self.stand.board(id, number, place).map(|place| self.charged(place))
    }

    pub fn ride(&mut self, id: PlayerId, motion: &Motion) {
        let Some(before) = self.stand.driven_by(id).cloned() else {
            return;
        };
        let way = (motion.x - before.x).hypot(motion.y - before.y);
        if way < LEAP {
            let charge = &mut self.charges[index(&before)];
            *charge = (*charge - way).max(0.0);
        }
        self.stand.drive(id, motion);
    }

    pub fn dismount(&mut self, id: PlayerId, place: &Park) -> Option<Scooter> {
        self.stand.park(id, place).map(|place| self.charged(place))
    }

    pub fn abandon(&mut self, id: PlayerId) -> Option<Scooter> {
        self.stand.abandon(id).map(|place| self.charged(place))
    }

    fn charged(&self, place: Parked) -> Scooter {
        let charge = self.charges[index(&place)];
        Scooter { place, charge }
    }
}

fn index(place: &Parked) -> usize {
    usize::from(place.number) - 1
}
