use crate::protocol::{Change, City, PlayerId, Scene};

const TURN: f64 = 10_000.0;
const SALUTE: f64 = 62_000.0;

/// Погода, время суток, вода, мост и салют, одни на всех.
#[derive(Default)]
pub struct SharedCity(Option<Turn>);

struct Turn {
    owner: PlayerId,
    since: f64,
    scene: Scene,
    salute: f64,
}

#[derive(Debug, PartialEq)]
pub enum Outcome {
    Changed,
    Kept,
}

impl SharedCity {
    pub fn show(&self) -> Option<City> {
        self.0.as_ref().map(|turn| City {
            by: turn.owner,
            scene: turn.scene.clone(),
            salute: turn.salute,
        })
    }

    pub fn forget(&mut self) {
        self.0 = None;
    }

    /// Кто сменил погоду, ещё десять секунд меняет её один. Самый первый игрок приносит свою, это сменой не считается.
    pub fn change(&mut self, id: PlayerId, change: Change, now: f64) -> Outcome {
        let Change { scene, salute } = change;
        let fresh = if salute { now + SALUTE } else { 0.0 };
        let Some(turn) = &mut self.0 else {
            self.0 = Some(Turn {
                owner: id,
                since: now - TURN,
                scene,
                salute: fresh,
            });
            return Outcome::Changed;
        };
        let burning = turn.salute > now;
        let over = now - turn.since >= TURN;
        if (turn.scene == scene && burning == salute) || (turn.owner != id && !over) {
            return Outcome::Kept;
        }
        if over {
            turn.owner = id;
            turn.since = now;
        }
        turn.scene = scene;
        turn.salute = if burning && salute { turn.salute } else { fresh };
        Outcome::Changed
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::protocol::{Daytime, Weather};

    fn wish(weather: Weather, salute: bool) -> Change {
        Change {
            scene: Scene {
                daytime: Daytime::Dusk,
                weather,
                flooded: false,
                raised: false,
            },
            salute,
        }
    }

    fn weather(city: &SharedCity) -> (PlayerId, Weather) {
        let city = city.show().unwrap();
        (city.by, city.scene.weather)
    }

    #[test]
    fn first_player_brings_weather_and_others_may_change_it_at_once() {
        let mut city = SharedCity::default();
        assert_eq!(city.show(), None);
        city.change(1, wish(Weather::Snow, false), 0.0);
        assert_eq!(city.change(2, wish(Weather::Storm, false), 1.0), Outcome::Changed);
        assert_eq!(weather(&city), (2, Weather::Storm));
    }

    #[test]
    fn owner_of_the_turn_keeps_changing_while_others_wait() {
        let mut city = SharedCity::default();
        city.change(1, wish(Weather::Clear, false), 0.0);
        city.change(1, wish(Weather::Rain, false), 100.0);
        assert_eq!(city.change(2, wish(Weather::Snow, false), 5000.0), Outcome::Kept);
        assert_eq!(city.change(1, wish(Weather::Storm, false), 9000.0), Outcome::Changed);
        assert_eq!(weather(&city), (1, Weather::Storm));
        assert_eq!(city.change(2, wish(Weather::Snow, false), 10_100.0), Outcome::Changed);
        assert_eq!(weather(&city), (2, Weather::Snow));
    }

    #[test]
    fn repeated_wish_does_not_take_the_turn() {
        let mut city = SharedCity::default();
        city.change(1, wish(Weather::Rain, false), 0.0);
        assert_eq!(city.change(2, wish(Weather::Rain, false), 50.0), Outcome::Kept);
        assert_eq!(weather(&city).0, 1);
    }

    #[test]
    fn salute_survives_weather_and_ends_by_itself_or_by_hand() {
        let mut city = SharedCity::default();
        let end = |city: &SharedCity| city.show().unwrap().salute;
        city.change(1, wish(Weather::Clear, false), 0.0);
        city.change(1, wish(Weather::Clear, true), 1000.0);
        assert_eq!(end(&city), 63_000.0);
        city.change(1, wish(Weather::Snow, true), 20_000.0);
        assert_eq!(end(&city), 63_000.0);
        assert_eq!(city.change(1, wish(Weather::Snow, false), 64_000.0), Outcome::Kept);
        city.change(1, wish(Weather::Snow, true), 70_000.0);
        assert_eq!(end(&city), 132_000.0);
        city.change(1, wish(Weather::Snow, false), 80_000.0);
        assert_eq!(end(&city), 0.0);
    }
}
