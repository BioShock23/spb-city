use std::f32::consts::FRAC_PI_2;

use crate::battle::bots::cover::Cover;
use crate::battle::bots::gun::{Gun, rank_of};
use crate::battle::bots::landing::Drop;
use crate::battle::bots::point::{Point, wrap};
use crate::battle::bots::wheel::Ride;
use crate::protocol::{Mode, Module, Motion, Pack, PlayerId, Stance, Weapon};
use crate::random::Dice;
use crate::wire::Angle;

const TURN_SPEED: f32 = 7.0;
const FASTEST: f32 = 1000.0;
const SWAP: f64 = 700.0;
const MOST_KITS: u8 = 3;

/// Характер бота.
pub struct Character {
    /// Меткость.
    pub skill: f32,
    /// Лезет ли на рожон.
    pub boldness: f32,
    /// Тянет ли к новым ящикам.
    pub greed: f32,
    /// Секунды до первого выстрела.
    pub reaction: (f32, f32),
    /// Обычный шаг.
    pub pace: f32,
    /// За сколько секунд до нужного срока уходит к новому кругу.
    pub early: f32,
    /// Какую долю дальности оружия держит.
    pub spacing: f32,
}

const ORDINARY: Character = Character {
    skill: 1.0,
    boldness: 0.55,
    greed: 0.45,
    reaction: (0.4, 0.75),
    pace: 3.4,
    early: 14.0,
    spacing: 0.5,
};
const CAREFUL: Character = Character {
    skill: 0.95,
    boldness: 0.25,
    greed: 0.3,
    reaction: (0.5, 0.9),
    pace: 2.6,
    early: 28.0,
    spacing: 0.75,
};
const BOLD: Character = Character {
    skill: 0.85,
    boldness: 0.95,
    greed: 0.35,
    reaction: (0.25, 0.55),
    pace: 4.2,
    early: 6.0,
    spacing: 0.25,
};
const MARKSMAN: Character = Character {
    skill: 1.35,
    boldness: 0.4,
    greed: 0.4,
    reaction: (0.45, 0.8),
    pace: 2.8,
    early: 18.0,
    spacing: 0.85,
};
const RUNNER: Character = Character {
    skill: 0.75,
    boldness: 0.7,
    greed: 0.9,
    reaction: (0.35, 0.7),
    pace: 5.0,
    early: 10.0,
    spacing: 0.35,
};
const CHARACTERS: [&Character; 5] = [&ORDINARY, &CAREFUL, &BOLD, &MARKSMAN, &RUNNER];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    /// В новый круг.
    Zone,
    /// К ящику с этим номером.
    Crate(u16),
    /// Куда глаза глядят.
    Roam,
    /// На врага.
    Hunt,
}

/// Куда и зачем идёт.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Goal {
    pub kind: Kind,
    pub place: Point,
}

/// Бот боя. Моменты времени в миллисекундах часов боя.
pub struct Bot {
    pub id: PlayerId,
    pub character: &'static Character,
    /// Меткость именно этого бота.
    pub skill: f32,
    pub health: u8,
    pub mode: Mode,
    pub stance: Stance,
    pub place: Point,
    pub height: f32,
    pub yaw: f32,
    pub pitch: f32,
    /// В какую сторону обходит препятствия: 1 или -1.
    pub side: f32,
    pub gun: Option<Gun>,
    pub kits: u8,
    pub modules: Vec<Module>,
    /// Что о нём последним узнал бой.
    pub told: Option<Motion>,

    pub goal: Option<Goal>,
    /// Когда выбрал цель.
    pub since: f64,
    pub path: Vec<Point>,
    /// Точка пути, к которой идёт, и как близко к ней подходил.
    pub leg: Option<(Point, f32)>,
    /// Сколько секунд не приближается к точке пути.
    pub stuck: f32,
    /// До какого времени стоит без цели.
    pub waits: f64,
    pub pace: f32,
    /// Ящики, к которым больше не идёт.
    pub avoided: Vec<u16>,
    /// Ящики, до которых не нашлось дороги.
    pub unreachable: Vec<u16>,
    /// Когда попросил открыть ящик.
    pub asked: Option<f64>,

    /// В кого целится.
    pub target: Option<PlayerId>,
    pub seen: f64,
    /// Когда сможет выстрелить в замеченного.
    pub ready: f64,
    /// Где видел цель в последний раз.
    pub last: Point,
    /// Решил, идти ли за пропавшей целью.
    pub decided: bool,
    /// Куда шагает в бою.
    pub footing: Option<Point>,
    pub shifts: f64,
    /// За чем прячется в перестрелке.
    pub cover: Option<Cover>,
    /// Сейчас сидит в укрытии, а не выглядывает.
    pub hiding: bool,
    /// Когда снова искать укрытие.
    pub searches: f64,
    /// Откуда услышал выстрел и до какого времени помнит.
    pub alert: Option<(Point, f64)>,
    pub angry: f64,
    pub deaf: f64,
    pub look: f32,
    pub thinks: f64,
    /// На сколько радиан смотрит мимо цели.
    pub off: f32,
    pub moving: f32,
    /// Сколько секунд ещё не прошагал.
    pub owed: f32,

    /// Место приземления.
    pub spot: Option<Point>,
    pub jumps: Option<f64>,
    pub drop: Option<Drop>,
    /// Угол спирали при посадке.
    pub orbit: Option<f32>,

    /// Машина, к которой идёт или которую ведёт.
    pub car: Option<u8>,
    /// Когда попросил машину.
    pub boards: Option<f64>,
    /// До какого времени не садится за руль.
    pub walks: f64,
    /// До какого времени бросил перестрелку и бежит к машине, чтобы давить.
    pub raids: f64,
    pub ride: Option<Ride>,
}

impl Bot {
    pub fn new(id: PlayerId, dice: &mut Dice) -> Self {
        let character = CHARACTERS[usize::from(id) % CHARACTERS.len()];
        Self {
            id,
            character,
            skill: character.skill * dice.between(0.88, 1.12),
            health: 100,
            mode: Mode::Plane,
            stance: Stance::Stand,
            place: Point::new(0.0, 0.0),
            height: 0.0,
            yaw: 0.0,
            pitch: 0.0,
            side: dice.side(),
            gun: None,
            kits: 0,
            modules: Vec::new(),
            told: None,
            goal: None,
            since: 0.0,
            path: Vec::new(),
            leg: None,
            stuck: 0.0,
            waits: 0.0,
            pace: 0.0,
            avoided: Vec::new(),
            unreachable: Vec::new(),
            asked: None,
            target: None,
            seen: 0.0,
            ready: 0.0,
            last: Point::new(0.0, 0.0),
            decided: false,
            footing: None,
            shifts: 0.0,
            cover: None,
            hiding: false,
            searches: 0.0,
            alert: None,
            angry: 0.0,
            deaf: 0.0,
            look: 0.0,
            thinks: 0.0,
            off: f32::INFINITY,
            moving: 0.0,
            owed: 0.0,
            spot: None,
            jumps: None,
            drop: None,
            orbit: None,
            car: None,
            boards: None,
            walks: 0.0,
            raids: 0.0,
            ride: None,
        }
    }

    pub fn weapon(&self) -> Weapon {
        self.gun.as_ref().map_or(Weapon::Empty, |gun| gun.weapon)
    }

    pub fn is_going_to(&self, kind: Kind) -> bool {
        self.goal.is_some_and(|goal| goal.kind == kind)
    }

    /// За каким ящиком идёт.
    pub fn wanted_crate(&self) -> Option<u16> {
        match self.goal?.kind {
            Kind::Crate(number) => Some(number),
            _ => None,
        }
    }

    pub fn uncover(&mut self) {
        (self.cover, self.hiding, self.stance) = (None, false, Stance::Stand);
    }

    /// Поворачивается к курсу yaw и отвечает, сколько до него осталось радиан.
    pub fn turn_to(&mut self, yaw: f32, dt: f32) -> f32 {
        self.turn(yaw, TURN_SPEED * dt)
    }

    pub fn turn(&mut self, yaw: f32, most: f32) -> f32 {
        let turn = wrap(yaw - self.yaw);
        self.yaw = wrap(self.yaw + turn.clamp(-most, most));
        turn.abs()
    }

    /// Что из этих вещей пригодится: оружие только лучше своего.
    pub fn wanted_from(&self, pack: &Pack) -> Pack {
        let best = pack.weapons.iter().copied().max_by_key(|&weapon| rank_of(weapon));
        Pack {
            weapons: Vec::from_iter(best.filter(|&weapon| rank_of(weapon) > rank_of(self.weapon()))),
            kits: pack.kits.min(MOST_KITS.saturating_sub(self.kits)),
            modules: Vec::from_iter(
                pack.modules
                    .iter()
                    .copied()
                    .filter(|module| !self.modules.contains(module)),
            ),
        }
    }

    /// Стоит ли идти к ящику. С голыми руками нужно только оружие.
    pub fn needs(&self, pack: &Pack) -> bool {
        let better = |&weapon: &Weapon| rank_of(weapon) > rank_of(self.weapon());
        let armed = self.gun.is_some();
        pack.weapons.iter().any(better)
            || armed && pack.kits > 0 && self.kits < MOST_KITS
            || armed && pack.modules.iter().any(|module| !self.modules.contains(module))
    }

    /// Забрал эти вещи. Новое оружие стреляет не раньше, чем смогло бы старое.
    pub fn collect(&mut self, got: &Pack, now: f64) {
        self.kits = (self.kits + got.kits).min(MOST_KITS);
        for &module in &got.modules {
            if !self.modules.contains(&module) {
                self.modules.push(module);
            }
        }
        for &weapon in &got.weapons {
            let next = self.gun.as_ref().map_or(0.0, Gun::next).max(now + SWAP);
            self.gun = Gun::new(weapon, next);
        }
    }

    /// Что выпадет, если бот погибнет.
    pub fn pack(&self) -> Pack {
        Pack {
            weapons: self.gun.iter().map(|gun| gun.weapon).collect(),
            kits: self.kits,
            modules: self.modules.clone(),
        }
    }

    /// Что рассказать бою: место и скорость с прошлого раза.
    pub fn motion(&mut self, at: f64) -> Motion {
        let same = |told: &&Motion| told.mode == self.mode || told.mode.is_in_air() && self.mode.is_in_air();
        let told = self.told.as_ref().filter(same);
        let told = told.filter(|told| at > told.at && at - told.at < 1000.0);
        let speed = |change: fn(&Motion, &Self) -> f32| {
            told.map_or(0.0, |told| {
                let seconds = ((at - told.at) / 1000.0) as f32;
                (change(told, self) / seconds).clamp(-FASTEST, FASTEST)
            })
        };
        let motion = Motion {
            at,
            mode: self.mode,
            stance: if self.mode == Mode::Walk {
                self.stance
            } else {
                Stance::Stand
            },
            weapon: self.weapon(),
            x: self.place.x,
            y: self.place.y,
            height: self.height,
            yaw: Angle(wrap(self.yaw)),
            pitch: Angle(self.pitch.clamp(-FRAC_PI_2, FRAC_PI_2)),
            vx: speed(|told, bot| bot.place.x - told.x),
            vy: speed(|told, bot| bot.place.y - told.y),
            spin: speed(|told, bot| wrap(bot.yaw - told.yaw.0)),
        };
        self.told = Some(motion.clone());
        motion
    }

    pub fn velocity(&self) -> (f32, f32) {
        self.told.as_ref().map_or((0.0, 0.0), |told| (told.vx, told.vy))
    }
}
