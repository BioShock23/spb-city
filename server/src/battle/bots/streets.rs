use std::collections::{BinaryHeap, HashMap};

use crate::battle::bots::field::{Buckets, Street, bounds_of};
use crate::battle::bots::paths::Cheapest;
use crate::battle::bots::point::Point;

const CAR_HALF: f32 = 0.95;
/// Сколько места у края занимают стоящие машины и сколько оставить до поребрика.
const PARKED: f32 = 2.1;
const KERB: f32 = 0.3;
const SHORTEST: f32 = 0.05;
const TURN_BACK: f32 = 30.0;
const AHEAD: f32 = 90.0;
const UNREACHABLE: f32 = 1e9;
const NOWHERE: usize = usize::MAX;

/// Прямой участок улицы между перекрёстками a и b.
struct Part {
    from: Point,
    to: Point,
    length: f32,
    along: Point,
    /// Сколько метров от оси может проехать машина.
    half: f32,
    /// То же, но мимо стоящих у края.
    clean: f32,
    a: usize,
    b: usize,
}

struct Crossing {
    place: Point,
    links: Vec<(usize, f32)>,
}

/// Ближайшее место на оси улицы.
#[derive(Debug, Clone, Copy)]
pub struct Spot {
    part: usize,
    /// Метров от начала участка.
    at: f32,
    pub place: Point,
    pub away: f32,
    /// Сколько до края проезжей части, на ней меньше нуля.
    pub outside: f32,
    pub clean: f32,
}

/// Дороги от всех перекрёстков к одной цели.
pub struct Route {
    goal: Spot,
    far: Vec<f32>,
    next: Vec<usize>,
}

/// Улицы, по которым боты ездят.
pub struct Streets {
    parts: Vec<Part>,
    crossings: Vec<Crossing>,
    near: Buckets<usize>,
}

impl Part {
    fn project(&self, index: usize, place: Point) -> Spot {
        let (dx, dy) = (place.x - self.from.x, place.y - self.from.y);
        let at = (dx * self.along.x + dy * self.along.y).clamp(0.0, self.length);
        let spot = Point::new(self.from.x + self.along.x * at, self.from.y + self.along.y * at);
        let away = spot.away(place);
        Spot {
            part: index,
            at,
            place: spot,
            away,
            outside: away - self.half,
            clean: self.clean,
        }
    }
}

impl Streets {
    pub fn new(streets: &[Street]) -> Self {
        let mut crossings = Vec::new();
        let mut known = HashMap::new();
        let mut crossing_at = |place: Point| {
            let key = ((place.x * 4.0).round() as i32, (place.y * 4.0).round() as i32);
            *known.entry(key).or_insert_with(|| {
                crossings.push(Crossing {
                    place,
                    links: Vec::new(),
                });
                crossings.len() - 1
            })
        };
        let mut parts = Vec::new();
        for street in streets {
            let half = (street.width / 2.0 - CAR_HALF).max(0.5);
            let has_parking = street.kind >= 2 && street.width >= 7.0;
            for ends in street.points.windows(2) {
                let (from, to) = (ends[0], ends[1]);
                let length = from.away(to);
                if length < SHORTEST {
                    continue;
                }
                parts.push(Part {
                    from,
                    to,
                    length,
                    along: Point::new((to.x - from.x) / length, (to.y - from.y) / length),
                    half,
                    clean: (half - if has_parking { PARKED } else { KERB }).max(0.5),
                    a: crossing_at(from),
                    b: crossing_at(to),
                });
            }
        }
        for part in &parts {
            crossings[part.a].links.push((part.b, part.length));
            crossings[part.b].links.push((part.a, part.length));
        }
        let near = Buckets::new(0..parts.len(), |&index| {
            let part: &Part = &parts[index];
            bounds_of(part.from, part.to, part.half + CAR_HALF)
        });
        Self { parts, crossings, near }
    }

    /// Место на улице, до проезжей части которой ближе всего. reach: на сколько квадратов смотреть вокруг.
    pub fn nearest(&self, place: Point, reach: i32) -> Option<Spot> {
        self.near
            .around(place, reach)
            .map(|&index| self.parts[index].project(index, place))
            .min_by(|one, two| one.outside.total_cmp(&two.outside))
    }

    /// Дороги к месту рядом с goal, не длиннее limit метров.
    pub fn lead(&self, goal: Point, limit: f32) -> Option<Route> {
        let goal = self.nearest(goal, 2)?;
        let mut route = Route {
            goal,
            far: vec![UNREACHABLE; self.crossings.len()],
            next: vec![NOWHERE; self.crossings.len()],
        };
        let mut queue = BinaryHeap::new();
        let reach = |route: &mut Route, queue: &mut BinaryHeap<Cheapest>, node: usize, cost: f32, from: usize| {
            if cost < route.far[node] {
                (route.far[node], route.next[node]) = (cost, from);
                queue.push(Cheapest { cost, node });
            }
        };
        let part = &self.parts[goal.part];
        reach(&mut route, &mut queue, part.a, goal.at, NOWHERE);
        reach(&mut route, &mut queue, part.b, part.length - goal.at, NOWHERE);
        while let Some(Cheapest { cost, node }) = queue.pop() {
            if cost > route.far[node] || cost > limit {
                continue;
            }
            for &(to, length) in &self.crossings[node].links {
                reach(&mut route, &mut queue, to, cost + length, node);
            }
        }
        Some(route)
    }

    /// Сколько метров ехать до цели. None: не доехать.
    pub fn distance(&self, route: &Route, spot: &Spot) -> Option<f32> {
        if spot.part == route.goal.part {
            return Some((spot.at - route.goal.at).abs());
        }
        let part = &self.parts[spot.part];
        let left = (route.far[part.a] + spot.at).min(route.far[part.b] + part.length - spot.at);
        (left < UNREACHABLE).then_some(left)
    }

    /// К какому перекрёстку ехать сначала. Разворачиваться на месте невыгодно.
    fn first(&self, route: &Route, spot: &Spot, yaw: f32) -> Option<usize> {
        if spot.part == route.goal.part {
            return None;
        }
        let part = &self.parts[spot.part];
        let forward = yaw.sin() * part.along.x + yaw.cos() * part.along.y;
        let cost = |node: usize, metres: f32, facing: f32| {
            route.far[node] + metres + if facing < -0.3 { TURN_BACK } else { 0.0 }
        };
        let back = (part.a, cost(part.a, spot.at, -forward));
        let on = (part.b, cost(part.b, part.length - spot.at, forward));
        let (best, spare) = if on.1 < back.1 { (on, back) } else { (back, on) };
        let returns = route.next[best.0] == spare.0 && spare.1 < UNREACHABLE;
        Some(if returns { spare.0 } else { best.0 })
    }

    /// Точки дороги к цели на ближайшие метры.
    pub fn path(&self, route: &Route, spot: &Spot, yaw: f32) -> Vec<Point> {
        let mut points = vec![spot.place];
        let mut last = spot.place;
        let mut node = self.first(route, spot, yaw).filter(|&node| node != NOWHERE);
        let mut left = AHEAD;
        while let Some(at) = node.filter(|_| left > 0.0) {
            let place = self.crossings[at].place;
            let gap = place.away(last);
            if gap > 0.4 {
                points.push(place);
                last = place;
            }
            left -= gap;
            node = Some(route.next[at]).filter(|&next| next != NOWHERE);
        }
        if left > 0.0 {
            points.push(route.goal.place);
        }
        points
    }
}
