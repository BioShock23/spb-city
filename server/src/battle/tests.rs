use super::*;
use crate::arenas::{ARENAS, Kind};
use crate::crates::{BATTLE_CELL, cell_at};
use crate::protocol::{Bag, Harm, Module, Ram, Ray, Ready, Stance, Stock};
use crate::wire::Angle;

const LIMITS: Limits = Limits {
    players: 200,
    neighbors: 64,
    sight: 600.0,
};

struct Stand {
    battle: Battle,
    now: f64,
    letters: Vec<Letter>,
}

impl Stand {
    fn new(fighters: usize) -> Self {
        let settings = Settings {
            fighters,
            ..Settings::default()
        };
        Self {
            battle: Battle::new(5, &ARENAS[0], 0.0, settings, LIMITS, 50),
            now: 0.0,
            letters: Vec::new(),
        }
    }

    /// Все в самолёте, до прилёта ещё полминуты.
    fn flying(people: usize, fighters: usize) -> Self {
        let mut stand = Self::new(fighters);
        for _ in 0..people {
            stand.join().unwrap();
        }
        stand.pass(GATHERING);
        stand
    }

    /// Все стоят в центре круга в десяти метрах друг от друга, перестрелка началась.
    fn fighting(people: usize, fighters: usize) -> Self {
        let mut stand = Self::flying(people, fighters);
        for id in 1..=fighters as PlayerId {
            stand.land(id, f32::from(id) * 10.0);
        }
        stand.pass(stand.battle.opened - stand.now);
        stand.letters.clear();
        stand
    }

    fn join(&mut self) -> Option<PlayerId> {
        let welcome = self.battle.join("", self.now);
        self.collect();
        welcome.map(|welcome| welcome.id)
    }

    fn collect(&mut self) {
        self.letters.extend(self.battle.mail());
    }

    fn say(&mut self, id: PlayerId, message: ClientMessage) {
        self.battle.receive(id, message, self.now);
        self.collect();
    }

    fn leave(&mut self, id: PlayerId) {
        self.battle.leave(id, self.now);
        self.collect();
    }

    fn pass(&mut self, time: f64) {
        self.now += time;
        self.battle.step(self.now);
        self.collect();
    }

    fn motion(&self, mode: Mode, x: f32) -> Motion {
        let center = self.battle.arena.center;
        Motion {
            at: self.now,
            mode,
            stance: Stance::Stand,
            weapon: Weapon::Empty,
            x: center.0 + x,
            y: center.1,
            height: 0.15,
            yaw: Angle(0.0),
            pitch: Angle(0.0),
            vx: 0.0,
            vy: 0.0,
            spin: 0.0,
        }
    }

    /// Ходит и за бота: его движение присылает ведущий.
    fn go(&mut self, id: PlayerId, mode: Mode, x: f32) {
        self.carry(id, Weapon::Empty, mode, x);
    }

    fn carry(&mut self, id: PlayerId, weapon: Weapon, mode: Mode, x: f32) {
        let motion = Motion {
            weapon,
            ..self.motion(mode, x)
        };
        match self.battle.fighters[&id].leader {
            0 => self.say(id, ClientMessage::Move(motion)),
            leader => {
                let bots = vec![crate::protocol::BotStep { id, motion }];
                self.say(leader, ClientMessage::Lead(Lead { bots }));
            }
        }
    }

    fn land(&mut self, id: PlayerId, x: f32) {
        self.go(id, Mode::Glide, x);
        self.go(id, Mode::Walk, x);
    }

    fn shoot(&mut self, id: PlayerId, target: PlayerId) {
        let shot = shot_at(target);
        self.say(id, ClientMessage::Shoot(shot));
    }

    fn harm(&mut self, id: PlayerId, left: u8) {
        self.say(id, ClientMessage::Harm(Harm { left }));
    }

    /// Во всём бою остаётся один ящик, рядом с этим бойцом.
    fn put_crate(&mut self, id: PlayerId, pack: Pack) {
        let motion = self.battle.world.motion(id).unwrap();
        self.battle.bags = Bags::new(vec![Stock {
            number: 1,
            cell: cell_at(motion.x, motion.y, BATTLE_CELL),
            pack,
        }]);
    }

    fn lift(&mut self, id: PlayerId, number: u16, pack: Pack) {
        self.swap(id, number, pack, Weapon::Empty);
    }

    fn swap(&mut self, id: PlayerId, number: u16, pack: Pack, left: Weapon) {
        self.say(id, ClientMessage::Lift(Lift { number, pack, left }));
    }

    fn told<T>(&mut self, pick: impl Fn(To, ServerMessage) -> Option<T>) -> Vec<T> {
        let letters = std::mem::take(&mut self.letters);
        letters
            .into_iter()
            .filter_map(|letter| pick(letter.to, letter.message))
            .collect()
    }

    fn placed(&mut self) -> Vec<(PlayerId, u8, u8)> {
        self.told(|_, message| match message {
            ServerMessage::Placed(Placed { id, place, kills }) => Some((id, place, kills)),
            _ => None,
        })
    }

    fn herds(&mut self) -> Vec<(PlayerId, Vec<PlayerId>)> {
        self.told(|to, message| match (to, message) {
            (To::One(id), ServerMessage::Herd(herd)) => Some((id, herd.bots.iter().map(|bot| bot.id).collect())),
            _ => None,
        })
    }

    fn cars(&mut self) -> Vec<Parked> {
        self.told(|_, message| match message {
            ServerMessage::Cars(Cars { cars }) => Some(cars),
            _ => None,
        })
        .concat()
    }

    fn scooters(&mut self) -> Vec<(To, Scooter)> {
        self.told(|to, message| match message {
            ServerMessage::Scooters(ScooterList { scooters }) => Some((to, scooters[0].clone())),
            _ => None,
        })
    }

    /// Стоит на столько метров восточнее самоката.
    fn stand_by(&mut self, id: PlayerId, scooter: &Scooter, shift: f32) {
        let motion = self.motion(Mode::Walk, 0.0);
        let (x, y) = (scooter.place.x + shift, scooter.place.y);
        self.say(id, ClientMessage::Move(Motion { x, y, ..motion }));
    }

    fn bags(&mut self) -> Vec<Bag> {
        self.told(|_, message| match message {
            ServerMessage::Bags(BagList { bags }) => Some(bags),
            _ => None,
        })
        .concat()
    }

    fn lifted(&mut self) -> Vec<(To, PlayerId, Pack)> {
        self.told(|to, message| match message {
            ServerMessage::Lifted(Lifted { by, pack, .. }) => Some((to, by, pack)),
            _ => None,
        })
    }

    fn lefts(&mut self) -> Vec<Weapon> {
        self.told(|_, message| match message {
            ServerMessage::Lifted(Lifted { left, .. }) => Some(left),
            _ => None,
        })
    }

    fn healed(&mut self) -> Vec<u8> {
        self.told(|_, message| match message {
            ServerMessage::Healed(Healed { left }) => Some(left),
            _ => None,
        })
    }
}

fn shot_at(target: PlayerId) -> Shot {
    let ray = Ray {
        x: 0.0,
        y: 0.0,
        height: 1.0,
        target,
        officer: 0,
    };
    Shot {
        weapon: Weapon::Barrett,
        quiet: false,
        rays: vec![ray],
    }
}

fn ready(ready: bool) -> ClientMessage {
    ClientMessage::Ready(Ready { ready })
}

#[test]
fn gathering_waits_for_newcomers_and_hurries_when_all_are_ready() {
    // Arrange
    let mut stand = Stand::new(20);
    stand.join().unwrap();
    stand.now = GATHERING - 5000.0;
    stand.join().unwrap();
    let extended = stand.battle.takeoff();

    // Act
    stand.say(1, ready(true));
    let half = stand.battle.takeoff();
    stand.say(2, ready(true));
    let all = stand.battle.takeoff();
    stand.say(2, ready(false));
    let changed = stand.battle.takeoff();
    stand.leave(2);
    let alone = stand.battle.takeoff();

    // Assert
    assert_eq!(
        [extended, half, all, changed, alone],
        [325_000.0, 325_000.0, 298_000.0, 325_000.0, 298_000.0]
    );
}

#[test]
fn newcomer_right_after_the_start_does_not_move_the_takeoff() {
    // Arrange
    let mut stand = Stand::new(20);
    stand.join().unwrap();
    stand.now = 10_000.0;

    // Act
    stand.join().unwrap();

    // Assert
    assert_eq!(stand.battle.takeoff(), GATHERING);
}

#[test]
fn newcomer_gets_the_round_then_all_cars_scooters_and_crates() {
    // Arrange
    let mut stand = Stand::new(20);

    // Act
    let welcome = stand.battle.join("Аня", 0.0).unwrap();
    let letters = stand.battle.mail();

    // Assert
    assert_eq!((welcome.city[0].by, welcome.crates.len()), (0, 0));
    let [_, round, cars, scooters, crates] = &letters[..] else {
        panic!("{letters:?}")
    };
    assert!(matches!(&round.message, ServerMessage::Round(round) if round.waiting == 1 && round.until == GATHERING));
    assert!(matches!(&cars.message, ServerMessage::Cars(cars) if cars.cars.len() == 32));
    assert!(matches!(&scooters.message, ServerMessage::Scooters(list) if list.scooters.len() == 64));
    assert!(matches!(&crates.message, ServerMessage::Crates(list) if list.crates.len() > 30));
}

#[test]
fn takeoff_adds_bots_and_closes_the_door() {
    // Arrange
    let mut stand = Stand::new(20);
    stand.join().unwrap();
    stand.join().unwrap();
    stand.letters.clear();

    // Act
    stand.pass(GATHERING);
    let round = stand.battle.round(stand.now);
    let herds = stand.herds();

    // Assert
    assert_eq!((round.phase, round.fighters, round.left), (Phase::Flight, 20, 20));
    assert_eq!(herds.iter().map(|(_, bots)| bots.len()).collect::<Vec<_>>(), [9, 9]);
    assert!(stand.battle.world.dots().is_empty());
    assert_eq!(stand.join(), None);
}

#[test]
fn nobody_suffers_on_the_ground_before_the_flight_and_in_the_plane() {
    // Arrange
    let mut stand = Stand::new(3);
    stand.join().unwrap();
    stand.join().unwrap();
    stand.go(1, Mode::Walk, 0.0);
    stand.go(2, Mode::Walk, 5.0);

    // Act
    stand.shoot(1, 2);
    stand.harm(2, 0);
    stand.pass(GATHERING);
    stand.go(2, Mode::Walk, 5.0);
    let late = stand.battle.mode(2);
    stand.harm(2, 0);
    stand.shoot(1, 2);
    stand.go(1, Mode::Glide, 0.0);
    stand.shoot(1, 2);

    // Assert
    assert_eq!(late, Mode::Plane);
    assert_eq!(stand.battle.world.level(2, stand.now), 100);
    assert_eq!(stand.battle.alive().len(), 3);
}

#[test]
fn glider_can_be_shot_and_nobody_returns_to_the_plane() {
    // Arrange
    let mut stand = Stand::flying(3, 3);
    stand.land(1, 0.0);
    stand.go(2, Mode::Glide, 10.0);

    // Act
    stand.go(1, Mode::Plane, 0.0);
    let mode = stand.battle.mode(1);
    stand.shoot(1, 2);

    // Assert
    assert_eq!(mode, Mode::Walk);
    assert_eq!(stand.placed(), [(2, 3, 0)]);
}

#[test]
fn glider_opens_again_on_the_way_from_a_roof_but_not_in_a_car() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);

    // Act
    stand.go(1, Mode::Glide, 0.0);
    stand.go(2, Mode::Car, 5.0);
    stand.go(2, Mode::Glide, 5.0);

    // Assert
    assert_eq!((stand.battle.mode(1), stand.battle.mode(2)), (Mode::Glide, Mode::Car));
}

#[test]
fn faller_opens_and_folds_the_glider_and_does_not_shoot() {
    // Arrange
    let mut stand = Stand::flying(2, 2);
    stand.land(2, 0.0);

    // Act
    let modes = [Mode::Fall, Mode::Glide, Mode::Fall].map(|mode| {
        stand.go(1, mode, 0.0);
        stand.battle.mode(1)
    });
    stand.shoot(1, 2);
    let missed = stand.placed();
    stand.shoot(2, 1);

    // Assert
    assert_eq!(modes, [Mode::Fall, Mode::Glide, Mode::Fall]);
    assert!(missed.is_empty());
    assert_eq!(stand.placed()[0].0, 1);
}

#[test]
fn zone_spares_only_the_first_glide() {
    // Arrange
    let mut stand = Stand::flying(2, 2);
    stand.land(1, 0.0);
    stand.go(2, Mode::Glide, 0.0);

    // Act
    stand.go(1, Mode::Glide, 0.0);

    // Assert
    let spared = |id| stand.battle.is_spared(id, stand.battle.opened);
    assert_eq!((spared(1), spared(2)), (false, true));
}

#[test]
fn deaths_give_places_from_the_last_to_the_winner() {
    // Arrange
    let mut stand = Stand::fighting(3, 4);

    // Act
    stand.shoot(1, 4);
    stand.harm(2, 0);
    stand.now += 1000.0;
    stand.shoot(1, 3);
    let placed = stand.placed();
    let round = stand.battle.round(stand.now);
    stand.harm(1, 0);
    stand.pass(5000.0);

    // Assert
    assert_eq!(placed, [(4, 4, 0), (2, 3, 0), (3, 2, 0), (1, 1, 2)]);
    assert_eq!((round.phase, round.left, round.fighters), (Phase::Over, 1, 4));
    assert_eq!(round.until, stand.now - 5000.0 + FAREWELL);
    assert_eq!(stand.placed(), []);
}

#[test]
fn newcomers_do_not_delay_the_flight_forever() {
    // Arrange
    let mut stand = Stand::new(20);
    stand.join();

    // Act
    for _ in 0..54 {
        stand.pass(8000.0);
        if let Some(id) = stand.join() {
            stand.leave(id);
        }
    }

    // Assert
    assert_eq!(stand.battle.phase, Phase::Flight);
}

#[test]
fn everyone_in_battle_is_seen_across_the_whole_ring() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);

    // Act
    stand.go(1, Mode::Walk, -600.0);
    stand.go(2, Mode::Walk, 600.0);

    // Assert
    let seen = stand.battle.world.neighbors(1, stand.now);
    assert!(seen.iter().any(|one| one.id == 2));
    assert_eq!(stand.battle.world.witnesses(1), [2]);
}

#[test]
fn dead_is_gone_for_others_but_keeps_looking() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    stand.harm(2, 0);

    // Act
    stand.go(2, Mode::Plane, 300.0);
    stand.pass(11_000.0);

    // Assert
    let seen = |id| Vec::from_iter(stand.battle.world.neighbors(id, stand.now).iter().map(|one| one.id));
    assert_eq!((seen(1), seen(2)), (vec![3], vec![3, 1]));
    assert_eq!(stand.battle.world.dots().len(), 2);
}

#[test]
fn leaver_takes_his_place_and_his_bots_go_to_another() {
    // Arrange
    let mut stand = Stand::flying(2, 6);
    let led_by = |stand: &Stand, id| stand.battle.fighters.values().filter(|one| one.leader == id).count();
    let before = [led_by(&stand, 1), led_by(&stand, 2)];
    stand.letters.clear();

    // Act
    stand.leave(1);
    let herds = stand.letters.clone();

    // Assert
    assert_eq!(before, [2, 2]);
    assert_eq!(stand.placed(), [(1, 6, 0)]);
    assert_eq!(led_by(&stand, 2), 4);
    let full = |letter: &Letter| {
        matches!(&letter.message, ServerMessage::Herd(herd) if herd.bots.len() == 4) && letter.to == To::One(2)
    };
    assert!(herds.iter().any(full));
}

#[test]
fn bot_obeys_only_its_leader_and_flies_until_led() {
    // Arrange
    let mut stand = Stand::flying(2, 4);
    let leader = stand.battle.fighters[&3].leader;
    let stranger = 3 - leader;
    let glide = |stand: &Stand| {
        let motion = stand.motion(Mode::Glide, 5.0);
        ClientMessage::Lead(Lead {
            bots: vec![crate::protocol::BotStep { id: 3, motion }],
        })
    };
    stand.pass(1000.0);
    let flown = stand.battle.world.motion(3).unwrap().clone();

    // Act
    let message = glide(&stand);
    stand.say(stranger, message.clone());
    let after_stranger = stand.battle.mode(3);
    stand.say(leader, message);

    // Assert
    let line = stand.battle.round(stand.now).flight;
    assert!((flown.x - line.x - line.vx).abs() < 0.5 && (flown.y - line.y - line.vy).abs() < 0.5);
    assert_eq!((after_stranger, stand.battle.mode(3)), (Mode::Plane, Mode::Glide));
}

#[test]
fn bot_shoots_opens_crates_and_wins_places_like_people() {
    // Arrange
    let mut stand = Stand::fighting(2, 3);
    let leader = stand.battle.fighters[&3].leader;

    // Act
    let shoot = |id| {
        ClientMessage::BotShoot(BotShot {
            id: 3,
            shot: shot_at(id),
        })
    };
    stand.say(3 - leader, shoot(leader));
    let ignored = stand.battle.alive().len();
    stand.put_crate(3, pack(&[Weapon::Rifle], 1, &[]));
    let lift = Lift {
        number: 1,
        pack: pack(&[], 1, &[]),
        left: Weapon::Empty,
    };
    stand.say(leader, ClientMessage::BotLift(BotLift { id: 3, lift }));
    stand.say(leader, shoot(3 - leader));

    // Assert
    assert_eq!(ignored, 3);
    assert_eq!(stand.battle.fighters[&3].supplies, 1);
    assert_eq!(stand.placed(), [(3 - leader, 3, 0)]);
    assert_eq!(stand.battle.fighters[&3].kills, 1);
}

#[test]
fn dead_leader_gives_bots_to_the_living_and_the_last_one_keeps_them() {
    // Arrange
    let mut stand = Stand::fighting(2, 5);

    // Act
    stand.harm(1, 0);
    let first = stand.battle.fighters[&4].leader;
    stand.now += 500.0;
    stand.go(1, Mode::Plane, 0.0);
    stand.harm(2, 0);

    // Assert
    assert_eq!(first, 2);
    let leaders = [3, 4, 5].map(|bot| stand.battle.fighters[&bot].leader);
    assert!(leaders.iter().all(|&leader| leader == 1 || leader == 2), "{leaders:?}");
}

#[test]
fn circle_hurts_only_those_outside_and_not_on_the_way_down() {
    // Arrange
    let mut stand = Stand::flying(4, 4);
    stand.land(1, 0.0);
    stand.land(2, 700.0);
    stand.go(3, Mode::Glide, 700.0);
    stand.pass(stand.battle.opened - stand.now);
    let levels = |stand: &Stand| [1, 2, 3, 4].map(|id| stand.battle.world.level(id, stand.now));

    // Act
    stand.pass(10_000.0);
    let early = levels(&stand);
    stand.pass(10_000.0);
    let late = levels(&stand);

    // Assert
    assert_eq!(early, [100, 90, 100, 100]);
    assert_eq!(late, [100, 80, 100, 94]);
}

#[test]
fn circle_ends_every_battle_and_the_strongest_wins() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    for (id, left) in [(1, 50), (2, 90), (3, 60)] {
        stand.go(id, Mode::Walk, 590.0);
        stand.harm(id, left);
    }

    // Act
    stand.pass(1e6);

    // Assert
    assert_eq!(stand.placed(), [(1, 3, 0), (3, 2, 0), (2, 1, 0)]);
    assert_eq!(stand.battle.phase, Phase::Over);
}

#[test]
fn wounds_do_not_heal_and_medkits_are_counted() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);
    stand.harm(1, 10);
    let heal = || ClientMessage::Heal(Heal { amount: 200 });

    // Act
    stand.pass(30_000.0);
    stand.say(1, heal());
    stand.put_crate(1, pack(&[], 1, &[]));
    stand.lift(1, 1, pack(&[], 3, &[]));
    stand.say(1, heal());
    stand.lift(1, 1, pack(&[], 1, &[]));
    stand.say(1, heal());
    stand.now += HEALING_REST;
    stand.say(1, heal());
    let opened = stand.battle.fighters[&1].supplies;

    // Assert
    assert_eq!(stand.healed(), [10, 60, 60, 60]);
    assert_eq!(opened, 1);
}

#[test]
fn medkits_need_a_pause() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);
    stand.harm(1, 10);
    stand.battle.fighters.get_mut(&1).unwrap().supplies = 3;
    let heal = || ClientMessage::Heal(Heal { amount: 30 });

    // Act
    stand.say(1, heal());
    stand.say(1, heal());
    stand.now += HEALING_REST;
    stand.say(1, heal());

    // Assert
    assert_eq!(stand.healed(), [40, 40, 70]);
}

fn pack(weapons: &[Weapon], kits: u8, modules: &[Module]) -> Pack {
    Pack {
        weapons: weapons.to_vec(),
        kits,
        modules: modules.to_vec(),
    }
}

#[test]
fn things_of_the_dead_lie_in_one_bag_and_each_goes_to_the_first_nearby() {
    // Arrange
    let mut stand = Stand::fighting(4, 4);
    stand.go(2, Mode::Walk, 20.0);
    let carried = pack(&[Weapon::Scar, Weapon::Pistol], 2, &[Module::Dot, Module::Long]);
    stand.say(2, ClientMessage::Pack(carried.clone()));
    stand.harm(2, 0);
    let bags = stand.bags();
    stand.go(3, Mode::Walk, 24.0);
    stand.go(4, Mode::Walk, 24.0);
    let number = bags[0].number;
    let mut lift = |id, pack| stand.lift(id, number, pack);

    // Act
    lift(1, carried.clone());
    lift(3, pack(&[Weapon::Scar], 1, &[Module::Long, Module::Scope]));
    lift(4, carried.clone());
    lift(3, carried.clone());

    // Assert
    assert_eq!(bags.into_iter().map(|bag| bag.pack).collect::<Vec<_>>(), [carried]);
    let nothing = Pack::default();
    assert_eq!(
        stand.lifted(),
        [
            (To::One(1), 1, nothing.clone()),
            (To::All, 3, pack(&[Weapon::Scar], 1, &[Module::Long])),
            (To::All, 4, pack(&[Weapon::Pistol], 1, &[Module::Dot])),
            (To::One(3), 3, nothing),
        ]
    );
}

#[test]
fn crate_things_go_one_by_one_and_only_to_those_in_its_cell() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    let inside = pack(&[Weapon::Scar, Weapon::Pistol], 1, &[Module::Dot]);
    stand.go(2, Mode::Walk, 200.0);
    stand.put_crate(1, inside.clone());

    // Act
    stand.lift(2, 1, inside.clone());
    stand.lift(1, 1, pack(&[Weapon::Scar], 0, &[]));
    stand.lift(3, 1, inside.clone());
    stand.lift(1, 1, inside.clone());

    // Assert
    let nothing = Pack::default();
    assert_eq!(
        stand.lifted(),
        [
            (To::One(2), 2, nothing.clone()),
            (To::All, 1, pack(&[Weapon::Scar], 0, &[])),
            (To::All, 3, pack(&[Weapon::Pistol], 1, &[Module::Dot])),
            (To::One(1), 1, nothing),
        ]
    );
}

#[test]
fn swapped_weapon_stays_in_the_crate_and_can_be_taken_back() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);
    stand.put_crate(1, pack(&[Weapon::Pistol], 1, &[]));
    stand.say(1, ClientMessage::Pack(pack(&[Weapon::Scar, Weapon::Rifle], 0, &[])));

    // Act
    stand.swap(1, 1, pack(&[Weapon::Pistol], 0, &[]), Weapon::Scar);
    let swapped = stand.battle.bags.crates()[0].pack.clone();
    let carried = stand.battle.fighters[&1].pack.weapons.clone();
    stand.say(1, ClientMessage::Pack(pack(&[Weapon::Pistol, Weapon::Rifle], 0, &[])));
    stand.swap(1, 1, pack(&[Weapon::Scar], 0, &[]), Weapon::Pistol);

    // Assert
    assert_eq!((swapped, carried), (pack(&[Weapon::Scar], 1, &[]), vec![Weapon::Rifle]));
    assert_eq!(stand.battle.bags.crates()[0].pack, pack(&[Weapon::Pistol], 1, &[]));
    assert_eq!(stand.lefts(), [Weapon::Scar, Weapon::Pistol]);
}

#[test]
fn nobody_leaves_a_weapon_that_is_not_theirs_or_without_a_swap() {
    // Arrange
    let mut stand = Stand::fighting(2, 2);
    let inside = pack(&[Weapon::Pistol], 1, &[]);
    stand.put_crate(1, inside.clone());
    stand.say(1, ClientMessage::Pack(pack(&[Weapon::Scar], 0, &[])));

    // Act
    stand.swap(1, 1, pack(&[], 1, &[]), Weapon::Scar);
    stand.swap(1, 1, inside, Weapon::Barrett);

    // Assert
    assert!(stand.battle.bags.crates()[0].pack.is_empty());
    assert_eq!(stand.battle.fighters[&1].pack.weapons, [Weapon::Scar]);
    assert_eq!(stand.lefts(), [Weapon::Empty, Weapon::Empty]);
}

#[test]
fn newcomer_learns_all_crates_and_bags_get_other_numbers() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    let crates = stand.told(|_, message| match message {
        ServerMessage::Crates(CrateList { crates }) => Some(crates),
        _ => None,
    });
    let known = stand.battle.bags.crates();
    stand.say(2, ClientMessage::Pack(pack(&[Weapon::Mp9], 0, &[])));

    // Act
    stand.harm(2, 0);

    // Assert
    assert!(crates.iter().all(|list| *list == known));
    let bag = stand.bags()[0].number;
    assert!(known.iter().all(|stock| stock.number != bag));
}

#[test]
fn bag_holds_the_last_weapon_when_the_pack_is_unknown() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    stand.carry(2, Weapon::Scar, Mode::Walk, 20.0);
    stand.go(2, Mode::Walk, 20.0);

    // Act
    stand.harm(2, 0);

    // Assert
    assert_eq!(stand.bags()[0].pack, pack(&[Weapon::Scar], 0, &[]));
}

#[test]
fn pack_is_trimmed_to_what_a_fighter_can_carry() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    let greedy = pack(
        &[Weapon::Empty, Weapon::Scar, Weapon::Scar, Weapon::Mp9, Weapon::Aa12],
        200,
        &[Module::Dot, Module::Dot],
    );

    // Act
    stand.say(2, ClientMessage::Pack(greedy));
    stand.harm(2, 0);

    // Assert
    let expected = pack(&[Weapon::Scar, Weapon::Mp9], 3, &[Module::Dot]);
    assert_eq!(stand.bags()[0].pack, expected);
}

#[test]
fn medkit_from_a_bag_heals() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    stand.say(2, ClientMessage::Pack(pack(&[], 1, &[])));
    stand.harm(2, 0);
    stand.harm(1, 10);
    stand.go(1, Mode::Walk, 20.0);
    let heal = || ClientMessage::Heal(Heal { amount: 50 });
    let number = stand.bags()[0].number;

    // Act
    stand.say(1, heal());
    stand.lift(1, number, pack(&[], 1, &[]));
    stand.say(1, heal());

    // Assert
    assert_eq!(stand.healed(), [10, 60]);
}

#[test]
fn bot_pack_is_told_by_its_leader_and_follows_the_bot() {
    // Arrange
    let mut stand = Stand::fighting(2, 3);
    let leader = stand.battle.fighters[&3].leader;
    let stranger = 3 - leader;
    let found = pack(&[Weapon::Mp9], 1, &[Module::Angled]);
    let tell = |pack| ClientMessage::BotPack(BotPack { id: 3, pack });

    // Act
    stand.say(leader, tell(found.clone()));
    stand.say(stranger, tell(Pack::default()));
    stand.leave(leader);
    let packs = stand.told(|to, message| match message {
        ServerMessage::Herd(herd) if to == To::One(stranger) => Some(herd.bots[0].pack.clone()),
        _ => None,
    });

    // Assert
    assert_eq!(packs, [found]);
}

#[test]
fn unarmed_leave_nothing() {
    let mut stand = Stand::fighting(3, 3);
    stand.harm(2, 0);
    assert_eq!(stand.bags(), []);
}

#[test]
fn car_goes_to_the_first_and_stays_where_its_driver_died() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    let car = stand.battle.garage.find(1).unwrap().clone();
    let beside = car.x - stand.battle.arena.center.0;
    let up = car.y - stand.battle.arena.center.1;
    let place = |stand: &Stand, mode, shift: f32| {
        let motion = stand.motion(mode, beside + shift);
        ClientMessage::Move(Motion {
            y: motion.y + up,
            ..motion
        })
    };
    for id in [1, 2] {
        let message = place(&stand, Mode::Walk, 2.0);
        stand.say(id, message);
    }

    // Act
    stand.say(1, ClientMessage::Board(Board { number: 1 }));
    stand.say(2, ClientMessage::Board(Board { number: 1 }));
    let message = place(&stand, Mode::Car, 50.0);
    stand.say(1, message);
    stand.harm(1, 0);
    let cars = stand.cars();

    // Assert
    assert_eq!(cars.iter().map(|car| car.driver).collect::<Vec<_>>(), [1, 1, 0]);
    assert!((cars[2].x - car.x - 50.0).abs() < 0.01);
}

#[test]
fn scooter_goes_to_the_first_nearby_and_stays_where_its_rider_died() {
    // Arrange
    let mut stand = Stand::fighting(3, 3);
    let scooter = stand.battle.scooters.find(1).unwrap();
    let mount = || ClientMessage::Mount(Mount { number: 1 });

    // Act
    stand.stand_by(1, &scooter, 50.0);
    stand.say(1, mount());
    stand.stand_by(1, &scooter, 2.0);
    stand.stand_by(2, &scooter, 2.0);
    stand.say(1, mount());
    stand.say(2, mount());
    stand.stand_by(1, &scooter, 40.0);
    stand.harm(1, 0);
    let told = stand.scooters();

    // Assert
    let riders = Vec::from_iter(told.iter().map(|(to, scooter)| (*to, scooter.place.driver)));
    assert_eq!(riders, [(To::One(1), 0), (To::All, 1), (To::One(2), 1), (To::All, 0)]);
    assert!((told[3].1.place.x - scooter.place.x - 40.0).abs() < 0.01);
}

#[test]
fn scooter_spends_charge_on_the_way_and_does_not_start_when_it_is_empty() {
    // Arrange
    let mut stand = Stand::fighting(2, 3);
    let scooter = stand.battle.scooters.find(1).unwrap();
    let mount = || ClientMessage::Mount(Mount { number: 1 });
    let leave_at = |x: f32| {
        ClientMessage::Dismount(Park {
            x,
            y: scooter.place.y,
            height: 0.15,
            yaw: Angle(0.0),
        })
    };

    // Act
    stand.stand_by(1, &scooter, 0.0);
    stand.say(1, mount());
    for step in 1..=5 {
        stand.stand_by(1, &scooter, step as f32 * 20.0);
    }
    stand.say(1, leave_at(scooter.place.x + 100.0));
    let ridden = stand.battle.scooters.find(1).unwrap();
    stand.say(1, mount());
    for step in 0..40 {
        stand.stand_by(1, &scooter, f32::from(step % 2 == 0) * 20.0);
    }
    stand.stand_by(1, &scooter, 0.0);
    stand.say(1, leave_at(scooter.place.x));
    stand.letters.clear();
    stand.say(1, mount());

    // Assert
    assert!((scooter.charge - ridden.charge - 100.0).abs() < 0.1);
    let [(to, empty)] = &stand.scooters()[..] else {
        panic!("ответ один");
    };
    assert_eq!((*to, empty.place.driver, empty.charge), (To::One(1), 0, 0.0));
}

#[test]
fn refused_driver_alone_learns_who_has_the_car_and_parking_is_told_to_all() {
    // Arrange
    let mut stand = Stand::fighting(2, 3);
    let car = stand.battle.garage.find(1).unwrap().clone();
    let shift = car.x - stand.battle.arena.center.0;
    let at_car = |stand: &Stand, mode, aside: f32| {
        let motion = stand.motion(mode, shift + aside);
        ClientMessage::Move(Motion { y: car.y, ..motion })
    };
    let board = || ClientMessage::Board(Board { number: 1 });
    let park = Park {
        x: car.x,
        y: car.y,
        height: car.height,
        yaw: car.yaw,
    };

    // Act
    for (mode, aside) in [(Mode::Walk, 50.0), (Mode::Car, 1.0), (Mode::Walk, 1.0)] {
        let message = at_car(&stand, mode, aside);
        stand.say(1, message);
        stand.say(1, board());
    }
    stand.say(1, ClientMessage::Park(park));
    let told = stand.told(|to, message| match message {
        ServerMessage::Cars(Cars { cars }) => Some((to, cars[0].number, cars[0].driver)),
        _ => None,
    });

    // Assert
    let refusal = (To::One(1), 1, 0);
    assert_eq!(told, [refusal, refusal, (To::All, 1, 1), (To::All, 1, 0)]);
}

#[test]
fn bot_boards_and_parks_by_the_word_of_its_leader_who_also_feels_its_rams() {
    // Arrange
    let mut stand = Stand::fighting(2, 3);
    let leader = stand.battle.fighters[&3].leader;
    let car = stand.battle.garage.find(1).unwrap().clone();
    let shift = car.x - stand.battle.arena.center.0;
    let go = |stand: &mut Stand, id, mode| {
        let motion = Motion {
            y: car.y,
            ..stand.motion(mode, shift)
        };
        let bots = vec![crate::protocol::BotStep {
            id,
            motion: motion.clone(),
        }];
        let message = if id == 3 {
            ClientMessage::Lead(Lead { bots })
        } else {
            ClientMessage::Move(motion)
        };
        stand.say(if id == 3 { leader } else { id }, message);
    };
    let board = || ClientMessage::BotBoard(BotBoard { id: 3, number: 1 });
    let ram = Ram {
        car: 0,
        target: 3,
        officer: 0,
        x: 3.0,
        y: 0.0,
        spin: 0.0,
    };
    let place = Park {
        x: car.x,
        y: car.y,
        height: car.height,
        yaw: car.yaw,
    };
    go(&mut stand, 3, Mode::Walk);

    // Act
    stand.say(3 - leader, board());
    stand.say(leader, board());
    go(&mut stand, 3, Mode::Car);
    go(&mut stand, 3 - leader, Mode::Car);
    stand.say(3 - leader, ClientMessage::Ram(ram));
    stand.say(leader, ClientMessage::BotPark(BotPark { id: 3, place }));
    let letters = std::mem::take(&mut stand.letters);

    // Assert
    let drivers = letters.iter().filter_map(|letter| match &letter.message {
        ServerMessage::Cars(Cars { cars }) => Some(cars[0].driver),
        _ => None,
    });
    let rammed = letters.iter().filter_map(|letter| match &letter.message {
        ServerMessage::Rammed(rammed) => Some((letter.to, rammed.by, rammed.target)),
        _ => None,
    });
    assert_eq!(Vec::from_iter(drivers), [3, 0]);
    assert_eq!(Vec::from_iter(rammed), [(To::One(leader), 3 - leader, 3)]);
}

#[test]
fn passengers_forgotten_in_the_plane_do_not_hold_the_battle() {
    let mut stand = Stand::flying(1, 20);
    stand.pass(1e6);
    assert_eq!(stand.battle.phase, Phase::Over);
    assert_eq!(stand.placed().len(), 20);
}

#[test]
fn arenas_have_enough_places_and_scattered_cars_and_scooters() {
    for arena in ARENAS {
        let away = |x: f32, y: f32| (x - arena.center.0).hypot(y - arena.center.1);
        let inner = arena.spots.iter().filter(|&&(x, y)| away(x, y) < arena.radius * 0.6);
        assert!(arena.spots.len() >= 40 && inner.count() >= 20, "{}", arena.name);
        assert!(arena.spots.iter().all(|&(x, y)| away(x, y) < arena.radius));
        assert_eq!(arena.cars.len(), if arena.kind == Kind::Tight { 0 } else { 32 });
        assert_eq!(arena.scooters.len(), if arena.kind == Kind::Tight { 10 } else { 64 });
        for (index, a) in arena.scooters.iter().enumerate() {
            assert!(away(a.0, a.1) < arena.radius);
            assert!(
                arena.scooters[..index]
                    .iter()
                    .all(|b| (a.0 - b.0).hypot(a.1 - b.1) > 25.0)
            );
        }
        for (index, a) in arena.cars.iter().enumerate() {
            assert!(away(a.0, a.1) < arena.radius);
            assert!(arena.cars[..index].iter().all(|b| (a.0 - b.0).hypot(a.1 - b.1) > 60.0));
        }
    }
}

#[test]
fn drover_takes_all_bots_and_people_get_them_only_while_it_is_silent() {
    // Arrange
    let mut stand = Stand::new(6);
    stand.join();
    stand.battle.drive(0.0);
    stand.pass(GATHERING);
    let awake = |stand: &mut Stand| stand.say(DROVER, ClientMessage::Lead(Lead { bots: Vec::new() }));
    awake(&mut stand);
    let count = |stand: &mut Stand| Vec::from_iter(stand.herds().into_iter().map(|(id, bots)| (id, bots.len())));

    // Act
    stand.pass(REVISION);
    let silent = {
        count(&mut stand);
        stand.pass(REVISION);
        count(&mut stand)
    };
    awake(&mut stand);
    stand.pass(REVISION);
    let back = count(&mut stand);

    // Assert
    assert_eq!(silent, [(1, 5), (DROVER, 0)]);
    assert_eq!(back, [(1, 0), (DROVER, 5)]);
}

#[test]
fn second_drover_is_not_welcome() {
    // Arrange
    let mut stand = Stand::new(6);
    stand.join();

    // Act
    let welcomes = [0.0, 0.0].map(|now| stand.battle.drive(now).map(|welcome| welcome.id));

    // Assert
    assert_eq!(welcomes, [Some(DROVER), None]);
}
