//! Играет бои одних ботов без сети и часов: сколько длится бой, как погибают и сколько стоит шаг.
//! cargo run --release --example battles [сколько боёв] [с какого места]
use std::collections::BTreeMap;
use std::time::{Duration, Instant};

use spb_server::arenas::ARENAS;
use spb_server::battle::{Battle, Settings};
use spb_server::protocol::{Mode, Phase, PlayerId, ServerMessage, Zone};
use spb_server::scenario::Scenario;
use spb_server::world::Limits;

const STEP: f64 = 1000.0 / 60.0;
/// Дольше этого вне круга на месте не стоят, в миллисекундах.
const STANDS: f64 = 12_000.0;
const LIMITS: Limits = Limits {
    players: 200,
    neighbors: 64,
    sight: 600.0,
};

#[derive(Default)]
struct Log {
    opened: f64,
    finished: f64,
    deaths: Vec<f64>,
    by_bullets: usize,
    shots: usize,
    hits: usize,
    lifts: usize,
    guns: usize,
    rides: usize,
    metres: f32,
    landed: BTreeMap<PlayerId, (f64, f64)>,
    /// Сколько раз пеший подолгу стоял снаружи круга, который уже сжимается. Перестрелка из укрытия тоже считается.
    stood: usize,
    slowest: Duration,
    total: Duration,
    steps: u32,
}

fn play(seed: u64, place: usize) -> Log {
    let mut battle = Battle::new(seed, &ARENAS[place], 0.0, Settings::default(), LIMITS, 50);
    let person = battle.join("Зритель", 0.0).expect("в новый бой пускают").id;
    let mut log = Log::default();
    let mut now = 300_000.0;
    let mut last = BTreeMap::new();
    let mut stands = BTreeMap::<PlayerId, (f32, f32, f64)>::new();
    let mut zone = None;
    battle.step(now);
    battle.leave(person, now);
    while log.finished == 0.0 && now < 1_200_000.0 {
        now += STEP;
        let started = Instant::now();
        battle.step(now);
        let spent = started.elapsed();
        log.slowest = log.slowest.max(spent);
        log.total += spent;
        log.steps += 1;
        for dot in battle.world().dots() {
            if dot.mode.is_in_air() {
                log.landed.entry(dot.id).or_insert((now, 0.0));
            } else if let Some((_, landed)) = log.landed.get_mut(&dot.id).filter(|(_, landed)| *landed == 0.0) {
                *landed = now;
            }
            let (left_x, left_y, since) = stands.entry(dot.id).or_insert((dot.x, dot.y, now));
            let is_late = zone.as_ref().is_some_and(|zone: &Zone| {
                now > zone.since && (dot.x - zone.to.x).hypot(dot.y - zone.to.y) > zone.to.radius
            });
            if dot.mode != Mode::Walk || !is_late || (dot.x - *left_x).hypot(dot.y - *left_y) > 1.0 {
                (*left_x, *left_y, *since) = (dot.x, dot.y, now);
            }
            log.stood += usize::from((STANDS..STANDS + STEP).contains(&(now - *since)));
            let (mode, x, y) = last
                .insert(dot.id, (dot.mode, dot.x, dot.y))
                .unwrap_or((dot.mode, dot.x, dot.y));
            if dot.mode == Mode::Car {
                log.rides += usize::from(mode != Mode::Car);
                log.metres += (dot.x - x).hypot(dot.y - y);
            }
        }
        for letter in battle.mail() {
            match letter.message {
                ServerMessage::Died(died) => {
                    log.deaths.push(now);
                    log.by_bullets += usize::from(died.by != 0);
                }
                ServerMessage::Fired(fired) => {
                    log.shots += 1;
                    log.hits += usize::from(fired.rays.iter().any(|ray| ray.target != 0));
                }
                ServerMessage::Lifted(lifted) if !lifted.pack.is_empty() => {
                    log.lifts += 1;
                    log.guns += lifted.pack.weapons.len();
                }
                ServerMessage::Round(round) => {
                    match round.phase {
                        Phase::Flight => log.opened = round.flight.since,
                        Phase::Over => log.finished = now,
                        _ => {}
                    }
                    zone = Some(round.zone);
                }
                _ => {}
            }
        }
    }
    log
}

fn main() {
    let mut args = std::env::args()
        .skip(1)
        .map(|arg| arg.parse::<usize>().expect("нужно число"));
    let (count, first) = (args.next().unwrap_or(ARENAS.len()), args.next().unwrap_or(0));
    println!(
        "место: длился, первая и десятая смерть, от пуль, выстрелов, попаданий, взято, оружия, поездок, метров, спуск, стояли, шаг мкс, худший мс"
    );
    let threads = Vec::from_iter((0..count).map(|index| {
        let place = (first + index) % ARENAS.len();
        std::thread::spawn(move || (place, play(index as u64 + 1, place)))
    }));
    for thread in threads {
        let (place, log) = thread.join().expect("бой доиграл");
        let after = |at: Option<&f64>| at.map_or(-1.0, |at| (at - log.opened) / 1000.0);
        let falls = log.landed.values().filter(|(_, landed)| *landed > 0.0);
        let falls = Vec::from_iter(falls.map(|(jumped, landed)| (landed - jumped) / 1000.0));
        println!(
            "{}\t{:.0}\t{:.0}\t{:.0}\t{}\t{}\t{}\t{}\t{}\t{}\t{:.0}\t{:.1}\t{}\t{:.0}\t{:.1}",
            ARENAS[place].name,
            after(Some(&log.finished)),
            after(log.deaths.get(1)),
            after(log.deaths.get(10)),
            log.by_bullets,
            log.shots,
            log.hits,
            log.lifts,
            log.guns,
            log.rides,
            log.metres,
            falls.iter().sum::<f64>() / falls.len().max(1) as f64,
            log.stood,
            (log.total / log.steps).as_micros(),
            log.slowest.as_secs_f64() * 1000.0,
        );
    }
}
