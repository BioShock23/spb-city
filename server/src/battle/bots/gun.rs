use crate::protocol::Weapon;
use crate::random::Dice;
use crate::weapons::{Rules, rules};

/// Как бот обращается с оружием.
pub struct Handling {
    /// Дальше не стреляет.
    pub reach: f32,
    /// Сколько выстрелов подряд.
    burst: (f32, f32),
    /// Во сколько раз медленнее предела.
    tempo: f64,
    /// Пауза между очередями, секунды.
    rest: (f32, f32),
    /// Перезарядка, секунды.
    reload: f64,
    /// Самый большой шанс попасть.
    pub most: f32,
    /// Что лучше, когда есть выбор.
    pub rank: u8,
    /// Как в браузере: client/src/weapon/catalog.ts.
    capacity: u8,
    pub spread: f32,
}

const RIFLE: Handling = Handling {
    reach: 75.0,
    burst: (3.0, 6.0),
    tempo: 1.2,
    rest: (0.5, 1.1),
    reload: 2.3,
    most: 0.5,
    rank: 5,
    capacity: 30,
    spread: 0.006,
};
const SCAR: Handling = Handling {
    reach: 85.0,
    burst: (2.0, 5.0),
    tempo: 1.15,
    rest: (0.55, 1.2),
    reload: 2.6,
    most: 0.5,
    rank: 6,
    capacity: 20,
    spread: 0.005,
};
const MP9: Handling = Handling {
    reach: 45.0,
    burst: (5.0, 10.0),
    tempo: 1.2,
    rest: (0.5, 1.0),
    reload: 2.1,
    most: 0.5,
    rank: 3,
    capacity: 30,
    spread: 0.009,
};
const APC9: Handling = Handling {
    reach: 50.0,
    burst: (4.0, 9.0),
    tempo: 1.2,
    rest: (0.5, 1.0),
    reload: 2.2,
    most: 0.5,
    rank: 4,
    capacity: 30,
    spread: 0.007,
};
const PISTOL: Handling = Handling {
    reach: 45.0,
    burst: (1.0, 3.0),
    tempo: 2.2,
    rest: (0.4, 0.9),
    reload: 1.7,
    most: 0.5,
    rank: 1,
    capacity: 15,
    spread: 0.002,
};
const BERETTA: Handling = Handling {
    reach: 45.0,
    burst: (1.0, 3.0),
    tempo: 2.2,
    rest: (0.45, 1.0),
    reload: 1.7,
    most: 0.5,
    rank: 2,
    capacity: 12,
    spread: 0.002,
};
const SHOTGUN: Handling = Handling {
    reach: 18.0,
    burst: (1.0, 2.0),
    tempo: 1.25,
    rest: (0.4, 0.9),
    reload: 3.4,
    most: 0.4,
    rank: 3,
    capacity: 7,
    spread: 0.045,
};
const AA12: Handling = Handling {
    reach: 15.0,
    burst: (2.0, 4.0),
    tempo: 1.2,
    rest: (0.5, 1.0),
    reload: 3.0,
    most: 0.4,
    rank: 4,
    capacity: 20,
    spread: 0.05,
};
const MRAD: Handling = Handling {
    reach: 110.0,
    burst: (1.0, 1.0),
    tempo: 1.5,
    rest: (0.9, 1.8),
    reload: 3.0,
    most: 0.2,
    rank: 5,
    capacity: 10,
    spread: 0.0015,
};
const BARRETT: Handling = Handling {
    reach: 110.0,
    burst: (1.0, 1.0),
    tempo: 2.0,
    rest: (1.2, 2.2),
    reload: 3.8,
    most: 0.14,
    rank: 5,
    capacity: 5,
    spread: 0.0015,
};
const AK12: Handling = Handling {
    reach: 78.0,
    burst: (3.0, 6.0),
    tempo: 1.2,
    rest: (0.5, 1.1),
    reload: 2.4,
    most: 0.5,
    rank: 5,
    capacity: 30,
    spread: 0.006,
};
const AKM: Handling = Handling {
    reach: 70.0,
    burst: (2.0, 5.0),
    tempo: 1.2,
    rest: (0.55, 1.2),
    reload: 2.5,
    most: 0.48,
    rank: 5,
    capacity: 30,
    spread: 0.007,
};
const VITYAZ: Handling = Handling {
    reach: 50.0,
    burst: (4.0, 9.0),
    tempo: 1.2,
    rest: (0.5, 1.0),
    reload: 2.2,
    most: 0.5,
    rank: 4,
    capacity: 30,
    spread: 0.007,
};
const PP2000: Handling = Handling {
    reach: 40.0,
    burst: (3.0, 7.0),
    tempo: 1.2,
    rest: (0.45, 0.9),
    reload: 2.0,
    most: 0.5,
    rank: 3,
    capacity: 20,
    spread: 0.009,
};
const SAIGA: Handling = Handling {
    reach: 18.0,
    burst: (1.0, 3.0),
    tempo: 1.3,
    rest: (0.45, 1.0),
    reload: 2.7,
    most: 0.4,
    rank: 4,
    capacity: 8,
    spread: 0.043,
};
const SVCH: Handling = Handling {
    reach: 110.0,
    burst: (1.0, 2.0),
    tempo: 1.9,
    rest: (0.8, 1.6),
    reload: 2.8,
    most: 0.28,
    rank: 6,
    capacity: 10,
    spread: 0.0025,
};

fn handling(weapon: Weapon) -> Option<&'static Handling> {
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
        Weapon::Ak12 => Some(&AK12),
        Weapon::Akm => Some(&AKM),
        Weapon::Vityaz => Some(&VITYAZ),
        Weapon::Pp2000 => Some(&PP2000),
        Weapon::Saiga => Some(&SAIGA),
        Weapon::Svch => Some(&SVCH),
    }
}

/// Что лучше, когда есть выбор. С голыми руками 0.
pub fn rank_of(weapon: Weapon) -> u8 {
    handling(weapon).map_or(0, |handling| handling.rank)
}

/// Оружие в руках бота: магазин, очередь и паузы. Время в миллисекундах.
pub struct Gun {
    pub weapon: Weapon,
    pub rules: &'static Rules,
    pub handling: &'static Handling,
    left: u8,
    burst: u8,
    next: f64,
    reloading: f64,
}

impl Gun {
    pub fn new(weapon: Weapon, next: f64) -> Option<Self> {
        let handling = handling(weapon)?;
        Some(Self {
            weapon,
            rules: rules(weapon)?,
            handling,
            left: handling.capacity,
            burst: 0,
            next,
            reloading: 0.0,
        })
    }

    pub fn interval(&self) -> f64 {
        self.rules.interval * self.handling.tempo
    }

    pub fn next(&self) -> f64 {
        self.next
    }

    pub fn wait(&mut self, until: f64) {
        self.next = until;
    }

    pub fn is_reloading(&self, now: f64) -> bool {
        now < self.reloading
    }

    pub fn is_ready(&self, now: f64) -> bool {
        now >= self.next && !self.is_reloading(now)
    }

    /// Начнёт ли следующий выстрел новую очередь: перед ней стоит проверить, видно ли цель.
    pub fn starts_burst(&self) -> bool {
        self.burst == 0
    }

    /// Выстрел: тратит патрон и назначает время следующего.
    pub fn pull(&mut self, now: f64, dice: &mut Dice) {
        let Handling { burst, rest, .. } = self.handling;
        if self.burst == 0 {
            self.burst = dice.between(burst.0, burst.1).round() as u8;
        }
        self.burst -= 1;
        self.left -= 1;
        let pause = if self.burst == 0 {
            f64::from(dice.between(rest.0, rest.1)) * 1000.0
        } else {
            0.0
        };
        self.next = now + self.interval() + pause;
        if self.left == 0 {
            self.reload(now);
        }
    }

    fn reload(&mut self, now: f64) {
        self.left = self.handling.capacity;
        self.burst = 0;
        self.reloading = now + self.handling.reload * 1000.0;
    }

    /// Спокойная минута: дозарядить начатый магазин.
    pub fn refill(&mut self, now: f64) {
        if self.left <= self.handling.capacity / 2 && !self.is_reloading(now) {
            self.reload(now);
        }
    }
}
