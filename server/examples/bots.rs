use std::env;
use std::f32::consts::TAU;
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::time::{Duration, Instant};

use anyhow::{Context, Result, bail};
use futures_util::{SinkExt, StreamExt};
use spb_server::protocol::{
    ClientMessage, Game, Hello, Mode, Motion, PlayerId, Ray, ServerMessage, Shot, VERSION, Weapon,
};
use spb_server::wire::Angle;
use tokio::time::{interval, sleep};
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::Message;

const PACE: Duration = Duration::from_millis(50);
const BETWEEN_SHOTS: Duration = Duration::from_millis(1100);
const AIM: f32 = 40.0;

#[derive(Default)]
struct Totals {
    bytes: AtomicU64,
    snapshots: AtomicU64,
    lags: std::sync::Mutex<Vec<f64>>,
}

#[tokio::main]
async fn main() -> Result<()> {
    let mut args = env::args().skip(1);
    let mut next = |default: &str| args.next().unwrap_or_else(|| default.into());
    let url = next("ws://127.0.0.1:5190/play");
    let count: u16 = next("10").parse().context("число ботов")?;
    let seconds: u64 = next("60").parse().context("секунды")?;
    let center: (f32, f32) = (next("0").parse()?, next("0").parse()?);
    let armed = next("") == "стреляют";

    let totals = Arc::new(Totals::default());
    let bots = (0..count).map(|index| tokio::spawn(play(url.clone(), index, center, armed, totals.clone())));
    let bots = Vec::from_iter(bots);
    sleep(Duration::from_secs(seconds)).await;
    let failed = bots.iter().filter(|bot| bot.is_finished()).count();
    let mut lags = std::mem::take(&mut *totals.lags.lock().unwrap());
    lags.sort_by(f64::total_cmp);
    let lag = |share: f64| {
        lags.get((lags.len() as f64 * share) as usize)
            .copied()
            .unwrap_or(f64::NAN)
    };
    let (bytes, snapshots) = (totals.bytes.load(Relaxed) as f64, totals.snapshots.load(Relaxed) as f64);
    let each = f64::from(count) * seconds as f64;
    println!(
        "ботов {count}, отвалилось {failed}\nна игрока: {:.1} КБ/с, {:.1} снимков/с, всего {:.1} Мбит/с\nпозиция старше снимка: p50 {:.0} мс, p99 {:.0} мс",
        bytes / each / 1024.0,
        snapshots / each,
        bytes * 8.0 / seconds as f64 / 1e6,
        lag(0.5),
        lag(0.99),
    );
    Ok(())
}

async fn play(url: String, index: u16, center: (f32, f32), armed: bool, totals: Arc<Totals>) -> Result<()> {
    let (mut socket, _) = connect_async(url).await?;
    let hello = Hello {
        version: VERSION,
        name: format!("Бот {}", index + 1),
        game: Game::City,
    };
    socket
        .send(Message::Binary(ClientMessage::Hello(hello).encode().into()))
        .await?;
    let mut pace = interval(PACE);
    let mut trigger = interval(BETWEEN_SHOTS);
    let mut target: Option<(PlayerId, Motion)> = None;
    let started = Instant::now();
    let mut server_start = 0.0;
    loop {
        tokio::select! {
            _ = pace.tick() => {
                let elapsed = started.elapsed();
                let motion = circle(index, elapsed.as_secs_f32(), center, server_start + elapsed.as_secs_f64() * 1000.0);
                socket.send(Message::Binary(ClientMessage::Move(motion).encode().into())).await?;
            }
            _ = trigger.tick(), if armed && index % 2 == 0 => {
                let Some((id, motion)) = &target else { continue };
                let lucky = started.elapsed().as_secs() % 3 == u64::from(index) % 3;
                let ray = Ray { x: motion.x, y: motion.y, height: motion.height + 1.2, target: if lucky { *id } else { 0 }, officer: 0 };
                let shot = Shot { weapon: Weapon::Pistol, rays: vec![ray] };
                socket.send(Message::Binary(ClientMessage::Shoot(shot).encode().into())).await?;
            }
            message = socket.next() => {
                let Some(message) = message else { bail!("сервер закрыл соединение") };
                let Message::Binary(bytes) = message? else { continue };
                totals.bytes.fetch_add(bytes.len() as u64, Relaxed);
                match ServerMessage::decode(&bytes) {
                    Ok(ServerMessage::Welcome(welcome)) => server_start = welcome.time - started.elapsed().as_secs_f64() * 1000.0,
                    Ok(ServerMessage::Snapshot(snapshot)) => {
                        totals.snapshots.fetch_add(1, Relaxed);
                        target = snapshot.neighbors.iter()
                            .find(|neighbor| neighbor.health > 0 && (neighbor.motion.x - center.0).hypot(neighbor.motion.y - center.1) < AIM)
                            .map(|neighbor| (neighbor.id, neighbor.motion.clone()));
                        if let Some(nearest) = snapshot.neighbors.first() {
                            totals.lags.lock().unwrap().push(snapshot.time - nearest.motion.at);
                        }
                    }
                    Ok(_) => {}
                    Err(_) => bail!("непонятное сообщение"),
                }
            }
        }
    }
}

fn circle(index: u16, time: f32, center: (f32, f32), at: f64) -> Motion {
    let driving = index % 2 == 1;
    let (radius, speed) = if driving {
        (30.0, 9.0)
    } else {
        (6.0 + f32::from(index % 5), 1.5)
    };
    let spin = speed / radius;
    let turn = (time * spin + f32::from(index) * 2.4).rem_euclid(TAU);
    Motion {
        at,
        mode: if driving { Mode::Car } else { Mode::Walk },
        weapon: if driving { Weapon::Empty } else { Weapon::Pistol },
        x: center.0 + radius * turn.sin(),
        y: center.1 + radius * turn.cos(),
        height: 0.0,
        yaw: Angle(turn + TAU / 4.0),
        pitch: Angle(0.0),
        vx: speed * turn.cos(),
        vy: -speed * turn.sin(),
        spin,
    }
}
