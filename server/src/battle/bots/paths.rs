use std::cmp::Ordering;
use std::collections::{BinaryHeap, VecDeque};

use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::Point;
use crate::protocol::PlayerId;

const DIAGONAL: f32 = std::f32::consts::SQRT_2;
const HURRY: f32 = 1.35;
const LIMIT: usize = 25_000;

/// Узел в очереди: первым выходит самый дешёвый.
#[derive(PartialEq)]
pub struct Cheapest {
    pub cost: f32,
    pub node: usize,
}

impl Eq for Cheapest {}

impl PartialOrd for Cheapest {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Cheapest {
    fn cmp(&self, other: &Self) -> Ordering {
        other.cost.total_cmp(&self.cost).then(other.node.cmp(&self.node))
    }
}

struct Request {
    id: PlayerId,
    from: Point,
    to: Point,
}

struct Search {
    id: PlayerId,
    start: usize,
    goal: usize,
    visited: usize,
}

/// Поиск дороги по сетке. Просьбы стоят в очереди, за раз просматривается ограниченное число клеток.
pub struct Paths {
    far: Vec<f32>,
    back: Vec<u32>,
    seen: Vec<u16>,
    queue: BinaryHeap<Cheapest>,
    waiting: VecDeque<Request>,
    round: u16,
    current: Option<Search>,
    ready: Vec<(PlayerId, Option<Vec<Point>>)>,
}

impl Paths {
    pub fn new(ground: &Ground) -> Self {
        let size = ground.size();
        Self {
            far: vec![0.0; size],
            back: vec![0; size],
            seen: vec![0; size],
            queue: BinaryHeap::new(),
            waiting: VecDeque::new(),
            round: 0,
            current: None,
            ready: Vec::new(),
        }
    }

    /// Новая просьба бота отменяет прежнюю.
    pub fn ask(&mut self, id: PlayerId, from: Point, to: Point) {
        self.forget(id);
        self.waiting.push_back(Request { id, from, to });
    }

    pub fn forget(&mut self, id: PlayerId) {
        self.waiting.retain(|request| request.id != id);
        self.ready.retain(|(owner, _)| *owner != id);
        self.current.take_if(|search| search.id == id);
    }

    /// Ответ на просьбу: снаружи None, пока ищет, внутри None, если дойти нельзя.
    pub fn answer(&mut self, id: PlayerId) -> Option<Option<Vec<Point>>> {
        let index = self.ready.iter().position(|(owner, _)| *owner == id)?;
        Some(self.ready.swap_remove(index).1)
    }

    pub fn is_searching(&self, id: PlayerId) -> bool {
        self.current.as_ref().is_some_and(|search| search.id == id)
            || self.waiting.iter().any(|request| request.id == id)
            || self.ready.iter().any(|(owner, _)| *owner == id)
    }

    pub fn step(&mut self, ground: &Ground, nodes: usize) {
        for _ in 0..nodes {
            let Some(search) = &mut self.current else {
                match self.waiting.pop_front() {
                    Some(request) => self.begin(ground, request),
                    None => return,
                }
                continue;
            };
            search.visited += 1;
            let next = self.queue.pop().filter(|_| search.visited <= LIMIT);
            match next {
                None => self.finish(None),
                Some(Cheapest { node, .. }) if node == search.goal => {
                    let path = self.collect(ground);
                    self.finish(path);
                }
                Some(Cheapest { node, .. }) => self.visit(ground, node),
            }
        }
    }

    fn begin(&mut self, ground: &Ground, Request { id, from, to }: Request) {
        let ends = ground.open_cell_near(from).zip(ground.open_cell_near(to));
        let Some((start, goal)) = ends.filter(|&(start, goal)| ground.are_joined(start, goal)) else {
            self.ready.push((id, None));
            return;
        };
        if start == goal {
            self.ready.push((id, Some(vec![ground.field.middle_of(goal)])));
            return;
        }
        if self.round == u16::MAX {
            self.seen.fill(0);
            self.round = 0;
        }
        self.round += 1;
        self.queue.clear();
        self.queue.push(Cheapest { cost: 0.0, node: start });
        (self.far[start], self.seen[start]) = (0.0, self.round);
        self.current = Some(Search {
            id,
            start,
            goal,
            visited: 0,
        });
    }

    fn visit(&mut self, ground: &Ground, cell: usize) {
        let Some(Search { goal, .. }) = self.current else {
            return;
        };
        let so = self.far[cell];
        for (next, diagonal) in ground.neighbors(cell) {
            let length = so + if diagonal { DIAGONAL } else { 1.0 };
            if self.seen[next] == self.round && self.far[next] <= length {
                continue;
            }
            (self.far[next], self.back[next], self.seen[next]) = (length, cell as u32, self.round);
            self.queue.push(Cheapest {
                cost: length + guess(next, goal, ground.field.width),
                node: next,
            });
        }
    }

    fn collect(&self, ground: &Ground) -> Option<Vec<Point>> {
        let &Search { start, goal, .. } = self.current.as_ref()?;
        let mut points = vec![ground.field.middle_of(goal)];
        let mut cell = goal;
        while cell != start {
            cell = self.back[cell] as usize;
            points.push(ground.field.middle_of(cell));
        }
        points.reverse();
        Some(ground.straighten(&points))
    }

    fn finish(&mut self, path: Option<Vec<Point>>) {
        if let Some(Search { id, .. }) = self.current.take() {
            self.ready.push((id, path));
        }
    }
}

/// Торопится: из-за этого дорога бывает чуть длиннее лучшей, зато находится быстрее.
fn guess(cell: usize, goal: usize, width: usize) -> f32 {
    let dx = (cell % width).abs_diff(goal % width) as f32;
    let dy = (cell / width).abs_diff(goal / width) as f32;
    (dx.max(dy) + (DIAGONAL - 1.0) * dx.min(dy)) * HURRY
}
