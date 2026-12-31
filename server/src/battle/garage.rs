use crate::protocol::{Motion, Park, Parked, PlayerId};
use crate::wire::Angle;

const REACH: f32 = 12.0;
/// Насколько место стоянки может отличаться от последнего известного.
const DRIFT: f32 = 30.0;

/// Общие машины боя. Машина достаётся первому.
pub struct Garage(Vec<Parked>);

impl Garage {
    pub fn new(places: &[(f32, f32, f32, f32)]) -> Self {
        let parked = |(index, &(x, y, height, yaw)): (usize, &(f32, f32, f32, f32))| Parked {
            number: index as u8 + 1,
            x,
            y,
            height,
            yaw: Angle(yaw),
            driver: 0,
        };
        Self(places.iter().enumerate().map(parked).collect())
    }

    pub fn cars(&self) -> &[Parked] {
        &self.0
    }

    pub fn all(&self) -> Vec<Parked> {
        self.0.clone()
    }

    pub fn find(&self, number: u8) -> Option<&Parked> {
        self.0.iter().find(|car| car.number == number)
    }

    pub fn board(&mut self, id: PlayerId, number: u8, (x, y): (f32, f32)) -> Option<Parked> {
        if self.driven(id).is_some() {
            return None;
        }
        let car = self.0.iter_mut().find(|car| car.number == number)?;
        if car.driver != 0 || (car.x - x).hypot(car.y - y) > REACH {
            return None;
        }
        car.driver = id;
        Some(car.clone())
    }

    /// Помнит, где едет водитель: здесь машина и встанет, если он пропадёт.
    pub fn drive(&mut self, id: PlayerId, motion: &Motion) {
        if let Some(car) = self.driven(id) {
            (car.x, car.y, car.height, car.yaw) = (motion.x, motion.y, motion.height, motion.yaw);
        }
    }

    pub fn transfer(&mut self, owner: PlayerId, next: PlayerId) -> Option<Parked> {
        if self.driven_by(next).is_some() {
            return None;
        }
        let car = self.driven(owner)?;
        car.driver = next;
        Some(car.clone())
    }

    pub fn park(&mut self, id: PlayerId, place: &Park) -> Option<Parked> {
        let car = self.driven(id)?;
        let near = (place.x - car.x).hypot(place.y - car.y) <= DRIFT && (place.height - car.height).abs() <= DRIFT;
        if near {
            (car.x, car.y, car.height, car.yaw) = (place.x, place.y, place.height, place.yaw);
        }
        car.driver = 0;
        Some(car.clone())
    }

    /// Водитель пропал: машина остаётся там, где он ехал.
    pub fn abandon(&mut self, id: PlayerId) -> Option<Parked> {
        let car = self.driven(id)?;
        car.driver = 0;
        Some(car.clone())
    }

    pub fn driven_by(&self, id: PlayerId) -> Option<&Parked> {
        self.0.iter().find(|car| car.driver == id)
    }

    fn driven(&mut self, id: PlayerId) -> Option<&mut Parked> {
        self.0.iter_mut().find(|car| car.driver == id)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn garage() -> Garage {
        Garage::new(&[(0.0, 0.0, 0.15, 1.0), (100.0, 0.0, 0.15, 2.0)])
    }

    fn place(x: f32) -> Park {
        Park {
            x,
            y: 0.0,
            height: 0.15,
            yaw: Angle(3.0),
        }
    }

    #[test]
    fn free_car_nearby_goes_to_the_first() {
        // Arrange
        let mut garage = garage();

        // Act
        let boarded = [(5, 1, 20.0), (5, 1, 11.0), (6, 1, 1.0), (6, 9, 1.0)]
            .map(|(id, number, x)| garage.board(id, number, (x, 0.0)).map(|car| car.driver));

        // Assert
        assert_eq!(boarded, [None, Some(5), None, None]);
    }

    #[test]
    fn parked_car_stays_near_the_last_known_place() {
        // Arrange
        let mut garage = garage();
        let mut leave_at = |x| {
            garage.board(5, 1, (garage.0[0].x, 0.0)).unwrap();
            garage.park(5, &place(x)).unwrap().x
        };

        // Act
        let places = [leave_at(20.0), leave_at(900.0), leave_at(f32::NAN)];

        // Assert
        assert_eq!(places, [20.0, 20.0, 20.0]);
        assert_eq!(garage.park(5, &place(20.0)), None);
    }
}
