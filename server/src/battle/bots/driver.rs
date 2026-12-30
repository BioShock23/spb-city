use crate::battle::bots::point::{Point, wrap};
use crate::battle::bots::streets::Spot;

const POWER: f32 = 7.5;
const BRAKES: f32 = 11.0;
const GRIP: f32 = 11.0;
const RADIUS: f32 = 4.4;
const HOLD: f32 = 7.0;
const AXLES: [f32; 2] = [1.4, -1.4];
const REVERSE: f32 = -4.5;
const CORNER: Corner = Corner {
    mild: 0.3,
    sharp: 1.5,
    fast: 21.0,
    slow: 7.5,
};

/// Насколько крутым бывает поворот и с какой скоростью его проходят.
struct Corner {
    mild: f32,
    sharp: f32,
    fast: f32,
    slow: f32,
}

/// Машина на ходу: где она, куда смотрит и с какой скоростью едет и вращается.
#[derive(Debug, Clone, Copy)]
pub struct Body {
    pub place: Point,
    pub yaw: f32,
    pub vx: f32,
    pub vy: f32,
    pub spin: f32,
}

/// Куда целиться и с какой скоростью ехать.
#[derive(Debug, Clone, Copy)]
pub struct Order {
    pub aim: Point,
    pub speed: f32,
    pub back: bool,
}

/// Что объехать: место и половина ширины.
#[derive(Debug, Clone, Copy)]
pub struct Obstacle {
    pub place: Point,
    pub size: f32,
}

/// Скорость вперёд и вбок.
pub fn speeds(body: &Body) -> (f32, f32) {
    let (sin, cos) = body.yaw.sin_cos();
    (body.vx * sin + body.vy * cos, body.vx * cos - body.vy * sin)
}

/// Как ехать, чтобы держаться пути со смещением offset вправо.
pub fn follow(body: &Body, points: &[Point], offset: f32, ceiling: f32) -> Order {
    let reach = (4.5 + speeds(body).0.abs() * 0.45).clamp(6.0, 22.0);
    let (place, way) = walk_path(points, reach);
    Order {
        aim: Point::new(place.x + way.y * offset, place.y - way.x * offset),
        speed: ceiling.min(corner_speed(points)),
        back: false,
    }
}

/// Новая скорость машины через dt секунд.
pub fn drive(body: &Body, order: &Order, dt: f32) -> Body {
    let (along, across) = speeds(body);
    let turn = wrap(body.place.heading_to(order.aim) - body.yaw);
    let wanted = match (order.back, turn.abs() > 1.3) {
        (true, _) => REVERSE,
        (false, true) => order.speed.min(5.5),
        (false, false) => order.speed,
    };
    let limit = if wanted * along < 0.0 || wanted.abs() < along.abs() {
        BRAKES
    } else {
        POWER * (1.25 - along.abs() / 60.0).clamp(0.4, 1.0)
    };
    let next = along + (wanted - along).clamp(-limit * dt, limit * dt);
    let bend = if turn.abs() > 1.4 || order.back {
        turn.signum() / RADIUS
    } else {
        2.0 * turn.sin() / body.place.away(order.aim).max(5.0)
    };
    let rate = (next.abs() / RADIUS).min(GRIP / next.abs().max(3.0));
    let wanted_spin = (next.abs() * bend.clamp(-1.0 / RADIUS, 1.0 / RADIUS)).clamp(-rate, rate);
    let spin = body.spin + (wanted_spin - body.spin) * (1.0 - (-dt * HOLD).exp());
    let slide = across * (-dt * 4.5).exp();
    let (sin, cos) = (body.yaw + spin * dt * 0.5).sin_cos();
    Body {
        vx: sin * next + cos * slide,
        vy: cos * next - sin * slide,
        spin,
        ..*body
    }
}

/// Возвращает на дорогу ту ось, которая съехала дальше.
pub fn keep_on_road(body: Body, nearest: impl Fn(Point) -> Option<Spot>, dt: f32) -> Body {
    let stray = AXLES.iter().filter_map(|&offset| {
        let axle = body.place.moved(body.yaw, offset);
        let axle = Point::new(axle.x + body.vx * dt, axle.y + body.vy * dt);
        nearest(axle)
            .filter(|spot| spot.outside > 0.0)
            .map(|spot| (spot, axle, offset))
    });
    let Some((spot, axle, offset)) = stray.max_by(|one, two| one.0.outside.total_cmp(&two.0.outside)) else {
        return body;
    };
    let (x, y) = ((spot.place.x - axle.x) / spot.away, (spot.place.y - axle.y) / spot.away);
    let pull = ((spot.outside * 6.0).min(5.0) - body.vx * x - body.vy * y).max(0.0);
    let rightward = x * body.yaw.cos() - y * body.yaw.sin();
    let nudge = rightward * offset.signum() * (spot.outside + 0.3).min(1.0) * 6.0 * dt;
    Body {
        vx: body.vx + x * pull,
        vy: body.vy + y * pull,
        spin: body.spin + nudge.clamp(-0.3, 0.3),
        ..body
    }
}

/// Отрезки пути: начало, направление и длина.
fn legs(points: &[Point]) -> impl Iterator<Item = (Point, Point, f32)> {
    points.windows(2).filter_map(|ends| {
        let length = ends[0].away(ends[1]);
        let way = Point::new((ends[1].x - ends[0].x) / length, (ends[1].y - ends[0].y) / length);
        (length > 1e-6).then_some((ends[0], way, length))
    })
}

/// Место на пути через reach метров и направление пути в нём.
fn walk_path(points: &[Point], reach: f32) -> (Point, Point) {
    let mut left = reach;
    let mut found = (points[0], Point::new(0.0, 1.0));
    for (from, way, length) in legs(points) {
        let along = left.min(length);
        found = (Point::new(from.x + way.x * along, from.y + way.y * along), way);
        if left <= length {
            break;
        }
        left -= length;
    }
    found
}

/// Скорость, с которой ещё можно успеть затормозить перед поворотами пути.
fn corner_speed(points: &[Point]) -> f32 {
    let (mut passed, mut allowed, mut before) = (0.0_f32, f32::INFINITY, None);
    for (_, way, length) in legs(points) {
        let heading = way.x.atan2(way.y);
        let turn = before.map_or(0.0, |before: f32| wrap(heading - before).abs());
        if turn > CORNER.mild {
            let share = ((turn - CORNER.mild) / (CORNER.sharp - CORNER.mild)).clamp(0.0, 1.0);
            let speed = CORNER.fast + (CORNER.slow - CORNER.fast) * share.sqrt();
            allowed = allowed.min((speed * speed + 12.0 * (passed - 5.0).max(0.0)).sqrt());
        }
        passed += length;
        before = Some(heading);
    }
    allowed
}

/// Где препятствие относительно пути: сколько метров вбок и вперёд.
fn mark_on_path(points: &[Point], place: Point, reach: f32) -> Option<(f32, f32)> {
    let mut passed = 0.0;
    let mut best: Option<(f32, f32)> = None;
    for (from, way, length) in legs(points) {
        if passed >= reach {
            break;
        }
        let (dx, dy) = (place.x - from.x, place.y - from.y);
        let (along, side) = (dx * way.x + dy * way.y, dx * way.y - dy * way.x);
        let fits = along > -2.0 && along < length + 2.0 && side.abs() < 12.0;
        if fits && best.is_none_or(|(known, _)| side.abs() < known.abs()) {
            best = Some((side, passed + along));
        }
        passed += length;
    }
    best.filter(|&(_, along)| along > 1.0 && along < reach)
}

/// Выбирает смещение от оси пути не больше room, при котором меньше всего мешают препятствия.
pub fn dodge(points: &[Point], obstacles: &[Obstacle], reach: f32, room: f32, wish: f32, current: f32) -> f32 {
    let marks = Vec::from_iter(obstacles.iter().filter_map(|obstacle| {
        let (side, along) = mark_on_path(points, obstacle.place, reach)?;
        Some((side, along, obstacle.size))
    }));
    let cost = |offset: f32| {
        let blocked = marks.iter().map(|&(side, along, size)| {
            ((size + 1.3 - (side - offset).abs()) / 0.8).clamp(0.0, 1.0) * (2.5 - along / reach * 1.5)
        });
        (offset - wish).abs() * 0.12 + (offset - current).abs() * 0.1 + blocked.sum::<f32>()
    };
    let step = (room / 5.0).max(0.5);
    (0..)
        .map(|index| index as f32 * step - room)
        .take_while(|&offset| offset <= room + 0.01)
        .min_by(|&one, &two| cost(one).total_cmp(&cost(two)))
        .unwrap_or(wish)
}
