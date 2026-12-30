use crate::battle::bots::Act;
use crate::battle::bots::bot::{Bot, Goal, Kind};
use crate::battle::bots::cover::{Cover, Covers};
use crate::battle::bots::crates::{Crate, Crates};
use crate::battle::bots::flow::Flow;
use crate::battle::bots::goals::{Wish, choose_crate, choose_footing, choose_spot, must_move};
use crate::battle::bots::ground::Ground;
use crate::battle::bots::gun::rank_of;
use crate::battle::bots::paths::Paths;
use crate::battle::bots::point::{Point, is_inside, somewhere_in};
use crate::battle::bots::rides::Rides;
use crate::battle::bots::scene::Scene;
use crate::battle::bots::senses::{Fighter, spot_target};
use crate::battle::bots::streets::Streets;
use crate::battle::bots::wheel::Leg;
use crate::protocol::{Circle, Lift, Mode, PlayerId, Stance};
use crate::random::Dice;

const REMEMBERS: f64 = 3500.0;
const LOST: f64 = 1300.0;
const HURT: u8 = 45;
/// Ближе безоружный врага к себе не подпускает.
const SCARED: f32 = 25.0;
/// Пока так близко есть безоружный, ящики достаются ему.
const NEEDY: f32 = 200.0;
const RUN: f32 = 5.6;
const STUCK: f32 = 1.3;
const REACH: f32 = 2.0;
const LOOT_REACH: f32 = 1.6;
const LOOT_FARTHEST: f32 = 220.0;
/// До какой стадии круга боты собирают вещи охотнее, чем воюют, и насколько ленятся самые нежадные.
const CALM_STAGE: u8 = 2;
const PICKY: f32 = 0.4;
const GOOD_RANK: u8 = 4;
const RETHINK: f64 = 9000.0;
const RETRY: f64 = 900.0;
const LEG: f32 = 110.0;
/// Как глубоко в новый круг заходят, доля его радиуса.
const DEPTH: (f32, f32) = (0.15, 0.8);
const HEARING: f32 = 75.0;
const DEAF: f64 = 3500.0;
const ALERT: f64 = 2200.0;
const ANGRY: f64 = 5000.0;
/// Как охотно смелый водитель останавливается ради врага, за одно решение.
const STOPS: f32 = 0.4;
const STOP_REACH: f32 = 45.0;
/// Слышит ли смелый бот в чужом выстреле приглашение.
const CURIOUS: f32 = 0.35;
/// Охота на человека: из какой дали идут, сколько ботов сразу и насколько неточно знают место.
const PROWL_REACH: f32 = 260.0;
const PROWL_CROWD: usize = 4;
const PROWL_BLUR: f32 = 22.0;
/// Укрытие: сколько миллисекунд сидит, сколько стреляет, как часто ищет новое и сколько ждёт пропавшего врага.
const HIDES: (f32, f32) = (700.0, 1500.0);
const PEEKS: (f32, f32) = (1500.0, 2800.0);
const SEARCH_EVERY: f64 = 1100.0;
const WAITS: f64 = 4500.0;
const AT_COVER: f32 = 1.0;
/// Как охотно смелый бросает перестрелку ради машины, за одно решение, и сколько миллисекунд до неё бежит.
const RAID: f32 = 0.12;
const RAID_TIME: f64 = 7000.0;

/// Решения бота, несколько раз в секунду. Меняет только самого бота: куда и зачем идёт, в кого целится,
/// куда шагает в бою и с какой скоростью. Ходьбой и стрельбой занимаются соседние части.
pub struct Brain<'a> {
    pub ground: &'a Ground,
    pub streets: &'a Streets,
    pub flow: &'a Flow,
    pub crates: &'a Crates,
    pub scene: &'a Scene<'a>,
    pub paths: &'a mut Paths,
    pub dice: &'a mut Dice,
    pub acts: &'a mut Vec<Act>,
}

impl<'a> Brain<'a> {
    fn rides(&self) -> Rides<'a> {
        Rides {
            ground: self.ground,
            streets: self.streets,
            scene: self.scene,
        }
    }

    fn covers(&self) -> Covers<'a> {
        Covers {
            ground: self.ground,
            scene: self.scene,
        }
    }

    fn soon(&mut self, (from, to): (f32, f32)) -> f64 {
        self.scene.now + f64::from(self.dice.between(from, to))
    }

    fn must_leave(&self, bot: &Bot) -> bool {
        must_move(bot, self.scene, self.flow.distance(self.ground, bot.place))
    }

    fn is_outside(&self, bot: &Bot) -> bool {
        !is_inside(&self.scene.circle, bot.place, 0.0)
    }

    pub fn think(&mut self, bot: &mut Bot) {
        let now = self.scene.now;
        if bot.mode == Mode::Car {
            return self.cruise(bot);
        }
        let enemy = self.notice(bot);
        let outside = self.is_outside(bot);
        if enemy.is_some() {
            bot.decided = false;
        }
        if bot.car.is_some() && now < bot.raids {
            return self.travel(bot);
        }
        if let Some(enemy) = enemy.filter(|_| !outside) {
            if bot.gun.is_some() {
                if !self.raid(bot, &enemy) {
                    self.fight(bot, &enemy);
                }
                return;
            }
            if bot.place.away(enemy.place) < SCARED && !is_closer_to_crate(bot, &enemy) {
                return self.flee(bot, &enemy);
            }
        }
        let is_chasing = bot.target.is_some() && !outside;
        if let Some(gun) = &mut bot.gun {
            if bot.target.is_none() {
                gun.refill(now);
            }
            if let Some(cover) = bot.cover.filter(|_| is_chasing && now - bot.seen < WAITS) {
                bot.look = bot.place.heading_to(bot.last);
                return self.use_cover(bot, cover);
            }
            if is_chasing {
                return self.chase(bot);
            }
        }
        self.travel(bot);
    }

    /// Услышал выстрел: оборачивается, смелый идёт посмотреть.
    pub fn hear(&mut self, bot: &mut Bot, noise: Point, is_hit: bool) {
        let now = self.scene.now;
        if !is_hit && (bot.target.is_some() || bot.place.away(noise) > HEARING || now < bot.deaf) {
            return;
        }
        bot.deaf = now + DEAF;
        bot.alert = Some((noise, now + ALERT));
        if is_hit {
            bot.angry = now + ANGRY;
        }
        let is_busy = bot.is_going_to(Kind::Zone) || bot.is_going_to(Kind::Hunt);
        let is_free = bot.mode == Mode::Walk && bot.gun.is_some() && bot.target.is_none() && !is_busy;
        let will = bot.character.boldness * if is_hit { 1.0 } else { CURIOUS };
        if is_free && self.dice.happens(will) {
            self.walk(bot, Kind::Hunt, noise);
        }
    }

    /// Сверяет бота с тем, кому на самом деле досталась машина.
    pub fn settle(&mut self, bot: &mut Bot) {
        self.rides().settle(bot, self.acts);
    }

    pub fn drive(&self, bot: &mut Bot, dt: f32) -> Leg {
        self.rides().step(bot, dt)
    }

    /// Приехал или застрял: выходит и дальше идёт пешком.
    pub fn alight(&mut self, bot: &mut Bot, leg: Leg) {
        let is_out = self.rides().leave(bot, self.acts);
        match bot.goal.filter(|_| is_out && leg == Leg::Arrived) {
            Some(goal) => self.walk(bot, goal.kind, goal.place),
            None => self.forget(bot, 0.0),
        }
    }

    /// Идёт пешком.
    fn walk(&mut self, bot: &mut Bot, kind: Kind, place: Point) {
        self.set_goal(bot, kind, place);
        if bot.mode != Mode::Car {
            bot.car = None;
            self.paths.ask(bot.id, bot.place, place);
        }
    }

    /// Может сначала пойти к машине, если на ней быстрее. За рулём пешая дорога не нужна.
    fn go(&mut self, bot: &mut Bot, kind: Kind, place: Point) {
        self.set_goal(bot, kind, place);
        if bot.mode != Mode::Car {
            bot.car = self.rides().choose(bot, &Goal { kind, place });
            let first = self.rides().place_of(bot).unwrap_or(place);
            self.paths.ask(bot.id, bot.place, first);
        }
    }

    fn set_goal(&mut self, bot: &mut Bot, kind: Kind, place: Point) {
        self.paths.forget(bot.id);
        bot.goal = Some(Goal { kind, place });
        (bot.since, bot.stuck) = (self.scene.now, 0.0);
        bot.path.clear();
    }

    /// Бросает цель и стоит wait миллисекунд.
    pub fn forget(&mut self, bot: &mut Bot, wait: f64) {
        self.paths.forget(bot.id);
        bot.avoided.extend(bot.wanted_crate());
        (bot.goal, bot.stuck, bot.waits) = (None, 0.0, self.scene.now + wait);
        bot.path.clear();
        if bot.mode != Mode::Car {
            (bot.car, bot.boards) = (None, None);
        }
    }

    /// К новому кругу все идут по общей карте дорог, она знает мосты и обходы.
    fn go_inside(&mut self, bot: &mut Bot) -> bool {
        let to = &self.scene.zone.to;
        let depth = to.radius * (1.0 - self.dice.between(DEPTH.0, DEPTH.1));
        let is_deep = |place: Point| place.away(to.into()) < depth;
        let Some(path) = self.flow.path(self.ground, bot.place, is_deep) else {
            return false;
        };
        let goal = Goal {
            kind: Kind::Zone,
            place: path.last().copied().unwrap_or(bot.place),
        };
        if bot.mode == Mode::Car || self.rides().choose(bot, &goal).is_some() {
            self.go(bot, goal.kind, goal.place);
        } else {
            self.set_goal(bot, goal.kind, goal.place);
            (bot.path, bot.car) = (path, None);
        }
        true
    }

    /// Дорога нашлась или нет.
    fn learn_path(&mut self, bot: &mut Bot) {
        match (self.paths.answer(bot.id), bot.wanted_crate()) {
            (None, _) => {}
            (Some(Some(path)), _) => bot.path = path,
            (Some(None), Some(number)) if bot.car.is_none() => {
                bot.unreachable.push(number);
                self.forget(bot, 0.0);
            }
            (Some(None), _) if bot.car.is_some() || bot.goal.is_some_and(|goal| goal.kind == Kind::Zone) => {
                // Теперь к кругу поведёт общая карта дорог: она знает и самые длинные.
                self.rides().refuse(bot);
                self.forget(bot, 0.0);
            }
            (Some(None), _) => self.forget(bot, RETRY),
        }
    }

    fn notice(&mut self, bot: &mut Bot) -> Option<Fighter> {
        let now = self.scene.now;
        let seen = spot_target(bot, &self.scene.fighters, self.ground, |id| self.scene.hunters(id));
        let Some(fighter) = seen else {
            if now - bot.seen > REMEMBERS {
                bot.target = None;
            }
            return None;
        };
        let reaction = f64::from(self.dice.between(bot.character.reaction.0, bot.character.reaction.1));
        if bot.target != Some(fighter.id) {
            (bot.target, bot.ready) = (Some(fighter.id), now + reaction * 1000.0);
        } else if now - bot.seen > LOST {
            bot.ready = now + reaction * 600.0;
        }
        (bot.seen, bot.last) = (now, fighter.place);
        seen
    }

    /// Дошёл до ящика: берёт нужное.
    fn open_crate(&mut self, bot: &mut Bot, number: u16) {
        let pack = self.crates.find(number).map(|one| bot.wanted_from(&one.pack));
        match pack.filter(|_| bot.asked.is_none()) {
            Some(pack) => {
                bot.asked = Some(self.scene.now);
                self.acts.push(Act::Lift(
                    bot.id,
                    Lift {
                        number,
                        pack,
                        left: bot.weapon(),
                    },
                ));
            }
            None => {
                bot.asked = None;
                self.forget(bot, 0.0);
            }
        }
    }

    fn arrive(&mut self, bot: &mut Bot, kind: Kind) {
        if let Kind::Crate(number) = kind {
            return self.open_crate(bot, number);
        }
        let rest = if kind == Kind::Roam {
            f64::from(self.dice.between(300.0, 4500.0))
        } else {
            0.0
        };
        self.forget(bot, rest);
        bot.look = bot.yaw + self.dice.between(-2.0, 2.0);
    }

    /// Пока круг просторный, все пылесосят карту, под конец ящики важны только жадным и плохо вооружённым.
    fn wants_crate(&mut self, bot: &Bot) -> bool {
        let greed = bot.character.greed;
        let will = if self.scene.zone.stage <= CALM_STAGE {
            1.0 - (1.0 - greed) * PICKY
        } else if rank_of(bot.weapon()) < GOOD_RANK {
            greed
        } else {
            greed * 0.5
        };
        self.dice.happens(will)
    }

    /// Место неподалёку от ближайшего человека. Точного бот не знает, иначе от него не спрятаться.
    fn trail(&mut self, bot: &Bot) -> Option<Point> {
        let scene = self.scene;
        if scene.zone.stage == 0 {
            return None;
        }
        let is_hunting = |fighter: &Fighter| {
            let hunters = scene.others_than(bot.id).filter(|other| {
                let near = |goal: Goal| goal.kind == Kind::Hunt && goal.place.away(fighter.place) < PROWL_BLUR * 2.0;
                other.target == Some(fighter.id) || other.goal.is_some_and(near)
            });
            hunters.count() < PROWL_CROWD
        };
        let prey = scene
            .fighters
            .iter()
            .filter(|fighter| {
                fighter.human
                    && bot.place.away(fighter.place) < PROWL_REACH
                    && is_inside(&scene.circle, fighter.place, 0.0)
                    && is_hunting(fighter)
            })
            .min_by(|one, two| {
                let away = |fighter: &Fighter| bot.place.away(fighter.place);
                away(one).total_cmp(&away(two))
            })?;
        let around = Circle {
            x: prey.place.x,
            y: prey.place.y,
            radius: PROWL_BLUR,
        };
        (0..6)
            .map(|_| somewhere_in(&around, 1.0, self.dice))
            .find(|&place| self.ground.is_connected(place))
    }

    /// Без оружия важнее всего ящик, даже когда пора в новый круг: тогда годится только тот, что внутри него.
    fn seek_gun(&mut self, bot: &mut Bot) -> bool {
        let scene = self.scene;
        let limits = if self.must_leave(bot) {
            &scene.zone.to
        } else {
            &scene.circle
        };
        let suits =
            |one: &&Crate| one.has_gun() && is_inside(limits, one.place, 0.0) && !bot.unreachable.contains(&one.number);
        let free = |one: &&Crate| suits(one) && !scene.is_claimed(one.number) && !bot.avoided.contains(&one.number);
        let choose = |crates: &mut dyn Iterator<Item = &'a Crate>| {
            choose_crate(bot, crates, scene, &scene.noises, f32::INFINITY)
        };
        let found =
            choose(&mut self.crates.full().filter(free)).or_else(|| choose(&mut self.crates.full().filter(suits)));
        match found {
            Some(&Crate { number, place, .. }) => self.go(bot, Kind::Crate(number), place),
            None => bot.unreachable.clear(),
        }
        found.is_some()
    }

    /// Ящик с чем-то нужным поблизости. Оружие оставляет безоружным соседям.
    fn seek_loot(&self, bot: &Bot) -> Option<(u16, Point)> {
        let mut others = self.scene.others_than(bot.id);
        let is_needy = others.any(|other| !other.armed && other.place.away(bot.place) < NEEDY);
        let crates = self.crates.full().filter(|one| {
            !(is_needy && one.has_gun())
                && !bot.avoided.contains(&one.number)
                && bot.needs(&one.pack)
                && !self.scene.is_claimed(one.number)
        });
        choose_crate(bot, crates, self.scene, &[], LOOT_FARTHEST).map(|one| (one.number, one.place))
    }

    fn choose_goal(&mut self, bot: &mut Bot) {
        let next = &self.scene.zone.to;
        if bot.gun.is_none() && self.seek_gun(bot) {
            return;
        }
        if self.must_leave(bot) {
            if self.go_inside(bot) {
                return;
            }
            if let Some(spot) = choose_spot(bot, next, 0.0, self.ground, self.scene, self.dice) {
                return self.go(bot, Kind::Zone, spot);
            }
        }
        if bot.gun.is_some() {
            if self.wants_crate(bot)
                && let Some((number, place)) = self.seek_loot(bot)
            {
                return self.go(bot, Kind::Crate(number), place);
            }
            if self.dice.happens(bot.character.boldness + 0.15)
                && let Some(prey) = self.trail(bot)
            {
                return self.go(bot, Kind::Hunt, prey);
            }
        }
        match choose_spot(bot, next, LEG, self.ground, self.scene, self.dice) {
            Some(spot) => self.go(bot, Kind::Roam, spot),
            None => bot.waits = self.scene.now + RETRY,
        }
    }

    fn is_stale(&self, bot: &Bot, goal: &Goal) -> bool {
        let is_late = || self.scene.now - bot.since > RETHINK && self.must_leave(bot);
        let is_ahead = || is_inside(&self.scene.zone.to, goal.place, 0.0);
        if bot.stuck > STUCK {
            return true;
        }
        match goal.kind {
            Kind::Zone => !is_ahead(),
            Kind::Crate(number) => {
                let is_useful = self.crates.find(number).is_some_and(|one| bot.needs(&one.pack));
                !is_useful || is_late() && (bot.gun.is_some() || !is_ahead())
            }
            Kind::Roam | Kind::Hunt => is_late(),
        }
    }

    fn travel(&mut self, bot: &mut Bot) {
        bot.uncover();
        bot.footing = None;
        self.learn_path(bot);
        if bot.goal.is_some_and(|goal| self.is_stale(bot, &goal)) {
            bot.side = -bot.side;
            self.forget(bot, 0.0);
        }
        let Some(goal) = bot.goal else {
            if self.scene.now >= bot.waits || self.must_leave(bot) {
                self.choose_goal(bot);
            }
            return;
        };
        if bot.car.is_some() {
            bot.pace = RUN;
            if !self.rides().approach(bot, self.acts) {
                self.walk(bot, goal.kind, goal.place);
            }
            return;
        }
        let is_crate = matches!(goal.kind, Kind::Crate(_));
        let reach = if is_crate { LOOT_REACH } else { REACH };
        let is_there = bot.place.away(goal.place) < reach || bot.path.is_empty();
        if !self.paths.is_searching(bot.id) && is_there {
            self.arrive(bot, goal.kind);
        }
        let in_hurry = is_crate || goal.kind == Kind::Zone || bot.gun.is_none();
        bot.pace = if in_hurry { RUN } else { bot.character.pace };
    }

    fn step_aside(&mut self, bot: &mut Bot, enemy: &Fighter, wish: Wish) {
        let is_moving = |place: Point| bot.place.away(place) > 0.7;
        if self.scene.now < bot.shifts && bot.footing.is_some_and(is_moving) {
            return;
        }
        let stands = matches!(wish, Wish::Distance(_)) && !self.dice.happens(0.8);
        bot.footing = if stands {
            None
        } else {
            choose_footing(bot, enemy.place, wish, self.ground, self.scene, self.dice)
        };
        bot.shifts = self.soon((600.0, 1700.0));
    }

    /// Прячется и выглядывает по очереди. Перезаряжается всегда в укрытии.
    fn use_cover(&mut self, bot: &mut Bot, cover: Cover) {
        let now = self.scene.now;
        let boldness = bot.character.boldness;
        let is_reloading = bot.gun.as_ref().is_some_and(|gun| gun.is_reloading(now));
        if !bot.hiding && (is_reloading || now >= bot.shifts) {
            let fear = if bot.health < HURT { 1.6 } else { 1.3 - boldness * 0.6 };
            bot.hiding = true;
            bot.shifts = self.soon((HIDES.0 * fear, HIDES.1 * fear));
        } else if bot.hiding && !is_reloading && now >= bot.shifts {
            let nerve = 0.8 + boldness * 0.5;
            bot.hiding = false;
            bot.shifts = self.soon((PEEKS.0 * nerve, PEEKS.1 * nerve));
        }
        let spot = if bot.hiding { cover.hide } else { cover.peek };
        let away = bot.place.away(spot);
        bot.footing = (away >= 0.3).then_some(spot);
        bot.pace = 4.6;
        bot.stance = if cover.low && bot.hiding && away < AT_COVER {
            Stance::Crouch
        } else {
            Stance::Stand
        };
    }

    /// Укрытие рядом, если боту оно сейчас нужно. Наглые чаще прут напролом.
    fn take_cover(&mut self, bot: &mut Bot, enemy: &Fighter, needs: bool) -> Option<Cover> {
        let now = self.scene.now;
        if let Some(cover) = bot.cover.filter(|cover| self.covers().holds(cover, enemy.place)) {
            return Some(cover);
        }
        if now < bot.searches {
            return None;
        }
        bot.uncover();
        bot.searches = now + SEARCH_EVERY;
        if !needs && !self.dice.happens(1.1 - bot.character.boldness * 0.7) {
            return None;
        }
        bot.cover = self.covers().find(bot.id, bot.place, enemy.place, self.dice);
        if bot.cover.is_some() {
            bot.hiding = needs;
            bot.shifts = self.soon(PEEKS);
        }
        bot.cover
    }

    fn raid(&mut self, bot: &mut Bot, enemy: &Fighter) -> bool {
        if !self.dice.happens(bot.character.boldness * RAID) {
            return false;
        }
        let Some((number, place)) = self.rides().choose_for_raid(bot, enemy) else {
            return false;
        };
        self.set_goal(bot, Kind::Hunt, enemy.place);
        (bot.car, bot.raids) = (Some(number), self.scene.now + RAID_TIME);
        self.paths.ask(bot.id, bot.place, place);
        true
    }

    fn fight(&mut self, bot: &mut Bot, enemy: &Fighter) {
        let now = self.scene.now;
        let Some(gun) = &bot.gun else { return };
        let (reach, is_reloading) = (gun.handling.reach, gun.is_reloading(now));
        let (boldness, spacing) = (bot.character.boldness, bot.character.spacing);
        let is_weak = bot.health < HURT && boldness < 0.6;
        let needs_cover = is_reloading && boldness < 0.8 || is_weak && self.dice.happens(0.6);
        if bot.place.away(enemy.place) > reach && !needs_cover {
            if boldness <= 0.4 && now >= bot.angry {
                return self.travel(bot);
            }
            let is_after = |goal: Goal| goal.kind == Kind::Hunt && goal.place.away(enemy.place) <= 15.0;
            if !bot.goal.is_some_and(is_after) {
                self.walk(bot, Kind::Hunt, enemy.place);
            }
            self.learn_path(bot);
            bot.uncover();
            (bot.footing, bot.pace) = (None, 4.6);
            return;
        }
        if bot.goal.is_some() && bot.wanted_crate().is_none() {
            self.forget(bot, 0.0);
        }
        if let Some(cover) = self.take_cover(bot, enemy, needs_cover) {
            return self.use_cover(bot, cover);
        }
        bot.stance = Stance::Stand;
        let wish = if needs_cover {
            Wish::Cover
        } else {
            Wish::Distance((reach * spacing * 0.6).max(5.0))
        };
        self.step_aside(bot, enemy, wish);
        bot.pace = if needs_cover { 4.8 } else { 2.4 + boldness };
    }

    fn flee(&mut self, bot: &mut Bot, enemy: &Fighter) {
        bot.uncover();
        self.step_aside(bot, enemy, Wish::Flee);
        bot.pace = RUN;
    }

    /// За рулём: едет к цели и давит людей. Ради врага останавливается, если смелый или в него уже попали.
    fn cruise(&mut self, bot: &mut Bot) {
        let now = self.scene.now;
        let enemy = self.notice(bot);
        let outside = self.is_outside(bot);
        if let Some(gun) = bot.gun.as_mut().filter(|_| bot.target.is_none()) {
            gun.refill(now);
        }
        if Rides::is_charging(bot) || !outside && self.rides().charge(bot) {
            return;
        }
        if let Some((enemy, gun)) = enemy.filter(|_| !outside).zip(bot.gun.as_ref())
            && bot.place.away(enemy.place) < STOP_REACH.min(gun.handling.reach)
        {
            let is_leaving = bot.is_going_to(Kind::Zone);
            let will = if is_leaving {
                0.0
            } else {
                bot.character.boldness * STOPS
            };
            if now < bot.angry || self.dice.happens(will) {
                return Rides::halt(bot);
            }
        }
        if bot.goal.is_some_and(|goal| self.is_stale(bot, &goal)) {
            self.forget(bot, 0.0);
        }
        if bot.goal.is_none() {
            self.choose_goal(bot);
        }
        if bot.goal.is_none() {
            Rides::halt(bot);
        }
    }

    /// Цель скрылась: смелые идут туда, где видели её в последний раз, остальные ждут за углом.
    fn chase(&mut self, bot: &mut Bot) {
        let now = self.scene.now;
        let is_deciding = !bot.is_going_to(Kind::Hunt) && now >= bot.waits && now - bot.seen > LOST && !bot.decided;
        if is_deciding {
            bot.decided = true;
            if self.dice.happens(bot.character.boldness + 0.15) {
                return self.walk(bot, Kind::Hunt, bot.last);
            }
            bot.waits = self.soon((800.0, 2600.0));
        }
        self.travel(bot);
    }
}

/// Ящик ближе к боту, чем к врагу: бежать к нему полезнее, чем от врага.
fn is_closer_to_crate(bot: &Bot, enemy: &Fighter) -> bool {
    let goal = bot.goal.filter(|goal| matches!(goal.kind, Kind::Crate(_)));
    goal.is_some_and(|goal| bot.place.away(goal.place) < enemy.place.away(goal.place))
}

/// Кого слышно: стрелявший не слышит сам себя.
pub fn can_hear(bot: &Bot, shooter: PlayerId, is_hit: bool) -> bool {
    bot.id != shooter && (bot.mode == Mode::Walk || is_hit && bot.mode == Mode::Car)
}
