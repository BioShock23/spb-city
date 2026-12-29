use crate::protocol::Weapon;

const THROUGH_CAR: f32 = 0.5;

/// Скорострельность и дробь те же, что в браузере: src/weapon/catalog.js.
pub struct Rules {
    pub interval: f64,
    pub rays: usize,
    pub range: f32,
    damage: f32,
    falloff: Option<(f32, f32)>,
}

const RIFLE: Rules = Rules {
    interval: 80.0,
    rays: 1,
    range: 350.0,
    damage: 16.0,
    falloff: None,
};
const PISTOL: Rules = Rules {
    interval: 140.0,
    damage: 26.0,
    ..RIFLE
};
const SHOTGUN: Rules = Rules {
    interval: 800.0,
    rays: 9,
    range: 50.0,
    damage: 14.0,
    falloff: Some((8.0, 22.0)),
};
const BERETTA: Rules = Rules {
    interval: 160.0,
    damage: 34.0,
    ..RIFLE
};
const MP9: Rules = Rules {
    interval: 60.0,
    damage: 12.0,
    ..RIFLE
};
const APC9: Rules = Rules {
    interval: 70.0,
    damage: 14.0,
    ..RIFLE
};
const SCAR: Rules = Rules {
    interval: 115.0,
    damage: 24.0,
    ..RIFLE
};
const AA12: Rules = Rules {
    interval: 220.0,
    rays: 8,
    range: 50.0,
    damage: 6.0,
    falloff: Some((6.0, 18.0)),
};
const MRAD: Rules = Rules {
    interval: 1200.0,
    damage: 100.0,
    ..RIFLE
};
const BARRETT: Rules = Rules {
    interval: 850.0,
    damage: 160.0,
    ..RIFLE
};

pub fn rules(weapon: Weapon) -> Option<&'static Rules> {
    match weapon {
        Weapon::Empty => None,
        Weapon::Rifle => Some(&RIFLE),
        Weapon::Pistol => Some(&PISTOL),
        Weapon::Shotgun => Some(&SHOTGUN),
        Weapon::Beretta => Some(&BERETTA),
        Weapon::Mp9 => Some(&MP9),
        Weapon::Apc9 => Some(&APC9),
        Weapon::Scar => Some(&SCAR),
        Weapon::Aa12 => Some(&AA12),
        Weapon::Mrad => Some(&MRAD),
        Weapon::Barrett => Some(&BARRETT),
    }
}

impl Rules {
    pub fn damage(&self, distance: f32, in_car: bool) -> f32 {
        let power = self
            .falloff
            .map_or(1.0, |(full, none)| ((none - distance) / (none - full)).clamp(0.0, 1.0));
        self.damage * power * if in_car { THROUGH_CAR } else { 1.0 }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shot_weakens_with_distance_and_bullet_does_not() {
        assert_eq!(SHOTGUN.damage(5.0, false), 14.0);
        assert_eq!(SHOTGUN.damage(15.0, false), 7.0);
        assert_eq!(SHOTGUN.damage(30.0, false), 0.0);
        assert_eq!(RIFLE.damage(300.0, false), 16.0);
    }

    #[test]
    fn car_takes_half() {
        assert_eq!(PISTOL.damage(5.0, true), 13.0);
        assert_eq!(MRAD.damage(5.0, true), 50.0);
    }
}
