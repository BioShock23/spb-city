use std::f32::consts::{PI, TAU};

use crate::battle::bots::field::{CELL, Field};
use crate::battle::bots::point::Point;

const STRIDE: f32 = 0.7;
const NEAR: usize = 6;
const FAR: usize = 60;
const FARTHEST: usize = 48;
const FLOOR: f32 = 0.15;
/// На сколько выше ног может быть полотно моста, чтобы на него шагнуть.
const STEP_UP: f32 = 2.1;
/// Дома выше пули не останавливают: в жизни они разной высоты, а на карте все одинаковые.
const ROOF: f32 = 14.0;
/// Машина у тротуара и расстояние, на которое из неё выталкивает.
const STILL: (f32, f32) = (2.55, 1.22);
const OUT: f32 = 0.01;
const CAR_ROOF: f32 = 1.45;
const BULLET_STEP: f32 = 0.4;

/// Соседние клетки: четыре по прямой и четыре по диагонали.
pub struct Steps {
    offsets: [isize; 8],
    across: [isize; 8],
}

/// Где бот может пройти и что закрывает обзор.
pub struct Ground {
    pub field: Field,
    /// К какому связному куску относится клетка, 0 у закрытых.
    labels: Vec<u16>,
    /// Самый большой кусок: из отрезанного двора бот никуда не уйдёт.
    main: u16,
    pub steps: Steps,
}

impl Steps {
    fn new(width: usize) -> Self {
        let up = width as isize;
        Self {
            offsets: [1, -1, up, -up, up + 1, up - 1, 1 - up, -1 - up],
            across: [1, -1, 0, 0, 1, -1, 1, -1],
        }
    }
}

impl Ground {
    pub fn new(field: Field) -> Self {
        let mut labels = vec![0; field.width * field.width];
        let (mut next, mut largest, mut main) = (1, 0, 0);
        let mut queue = Vec::new();
        for start in 0..labels.len() {
            if labels[start] != 0 || field.closed.get(start) || next == u16::MAX {
                continue;
            }
            let mut size = 0;
            labels[start] = next;
            queue.push(start);
            while let Some(cell) = queue.pop() {
                size += 1;
                for near in [cell + 1, cell - 1, cell + field.width, cell - field.width] {
                    if labels[near] == 0 && !field.closed.get(near) {
                        labels[near] = next;
                        queue.push(near);
                    }
                }
            }
            if size > largest {
                (largest, main) = (size, next);
            }
            next += 1;
        }
        Self {
            steps: Steps::new(field.width),
            field,
            labels,
            main,
        }
    }

    pub fn size(&self) -> usize {
        self.labels.len()
    }

    /// Куда можно шагнуть из клетки: сосед и шаг ли это по диагонали. Угол дома по диагонали не срезать.
    /// Клетки у края сетки всегда закрыты, поэтому за край отсюда не попасть.
    pub fn neighbors(&self, cell: usize) -> impl Iterator<Item = (usize, bool)> {
        self.steps
            .offsets
            .iter()
            .zip(&self.steps.across)
            .enumerate()
            .filter_map(move |(index, (&offset, &across))| {
                let (next, diagonal) = (cell.wrapping_add_signed(offset), index > 3);
                let open = self.is_open_cell(next)
                    && (!diagonal
                        || self.is_open_cell(cell.wrapping_add_signed(across))
                            && self.is_open_cell(next.wrapping_add_signed(-across)));
                open.then_some((next, diagonal))
            })
    }

    pub fn is_open_cell(&self, cell: usize) -> bool {
        self.labels[cell] != 0
    }

    pub fn is_open(&self, place: Point) -> bool {
        self.field.cell_at(place).is_some_and(|cell| self.is_open_cell(cell))
    }

    fn is_main(&self, cell: usize) -> bool {
        self.labels[cell] == self.main
    }

    /// Можно ли дойти отсюда до остального города.
    pub fn is_connected(&self, place: Point) -> bool {
        self.field.cell_at(place).is_some_and(|cell| self.is_main(cell))
    }

    pub fn are_joined(&self, one: usize, two: usize) -> bool {
        self.labels[one] == self.labels[two]
    }

    /// Свободно ли вокруг на away метров: для посадки.
    pub fn is_wide(&self, place: Point, away: f32) -> bool {
        self.is_open(place) && (0..8).all(|turn| self.is_open(place.moved(turn as f32 * PI / 4.0, away)))
    }

    /// Идёт вдоль отрезка, пока suits отвечает да.
    fn along(&self, from: Point, to: Point, suits: impl Fn(Option<usize>) -> bool) -> bool {
        let count = (from.away(to) / STRIDE).ceil() as usize;
        (1..count).all(|step| suits(self.field.cell_at(from.toward(to, step as f32 / count as f32))))
    }

    /// Пройти по прямой не мешают ни дома, ни вода, ни заборы.
    pub fn is_clear(&self, from: Point, to: Point) -> bool {
        self.along(from, to, |cell| cell.is_some_and(|cell| self.is_open_cell(cell))) && self.is_open(to)
    }

    /// Дома не закрывают обзор. Заборы и вода видеть не мешают.
    pub fn sees(&self, from: Point, to: Point) -> bool {
        self.along(from, to, |cell| cell.is_none_or(|cell| !self.field.tall.get(cell)))
    }

    /// Ближайшая подходящая клетка, смотрит кругами до steps клеток.
    fn nearest(&self, place: Point, steps: usize, suits: impl Fn(usize) -> bool) -> Option<usize> {
        let around = (1..=steps).flat_map(|away| {
            (0..away * 8).map(move |turn| place.moved(turn as f32 * TAU / (away * 8) as f32, away as f32 * CELL))
        });
        std::iter::once(place)
            .chain(around)
            .filter_map(|place| self.field.cell_at(place))
            .find(|&cell| suits(cell))
    }

    /// Ближайшая свободная клетка, лучше такая, откуда есть выход в город.
    pub fn open_cell_near(&self, place: Point) -> Option<usize> {
        self.nearest(place, NEAR, |cell| self.is_main(cell))
            .or_else(|| self.nearest(place, NEAR, |cell| self.is_open_cell(cell)))
    }

    pub fn main_cell_near(&self, place: Point) -> Option<usize> {
        self.nearest(place, FAR, |cell| self.is_main(cell))
    }

    /// Убирает лишние повороты: ведёт сразу к самой дальней точке, до которой дорога прямая.
    pub fn straighten(&self, points: &[Point]) -> Vec<Point> {
        let mut kept = Vec::new();
        let (mut from, mut at) = (points[0], 0);
        while at + 1 < points.len() {
            let (mut next, mut step) = (at + 1, 2);
            while step <= FARTHEST && at + step < points.len() && self.is_clear(from, points[at + step]) {
                next = at + step;
                step = (step * 3).div_ceil(2);
            }
            (from, at) = (points[next], next);
            kept.push(from);
        }
        kept
    }

    /// Пол под точкой: земля или самое высокое полотно ниже highest. None: вода.
    pub fn floor(&self, place: Point, highest: f32) -> Option<f32> {
        let decks = self.field.decks.at(place).iter().filter_map(|deck| {
            let (dx, dy) = (deck.to.x - deck.from.x, deck.to.y - deck.from.y);
            let along = (place.x - deck.from.x) * dx + (place.y - deck.from.y) * dy;
            let share = (along / (dx * dx + dy * dy + 1e-9)).clamp(0.0, 1.0);
            let height = deck.low + (deck.high - deck.low) * share + FLOOR;
            (height < highest && deck.from.toward(deck.to, share).away(place) < deck.half).then_some(height)
        });
        let wet = self.field.cell_at(place).is_some_and(|cell| self.field.wet.get(cell));
        decks.chain((!wet).then_some(FLOOR)).reduce(f32::max)
    }

    /// Пол для того, чьи ноги сейчас на высоте height.
    pub fn height_at(&self, place: Point, height: f32) -> Option<f32> {
        self.floor(place, height + STEP_UP)
    }

    /// Стоит ли здесь машина у тротуара.
    pub fn is_still(&self, place: Point) -> bool {
        self.field.stills.at(place).iter().any(|still| {
            let (along, aside) = still.place.ahead_and_aside(still.yaw, place);
            along.abs() < STILL.0 && aside.abs() < STILL.1
        })
    }

    /// Останавливает ли что-нибудь пулю в этой точке.
    fn stops_bullet(&self, place: Point, height: f32) -> bool {
        (height < ROOF && self.field.is_stone(place))
            || (height < CAR_ROOF && self.is_still(place))
            || height <= self.height_at(place, height).unwrap_or(0.0)
    }

    /// Долетит ли пуля. Точнее, чем sees: учитывает высоту, машины и землю, но и дольше.
    pub fn is_shot_clear(&self, (from, eyes): (Point, f32), (to, chest): (Point, f32), spare: f32) -> bool {
        let length = from.away(to);
        let count = ((length - spare) / BULLET_STEP).max(0.0) as usize;
        !(1..=count).any(|step| {
            let share = step as f32 * BULLET_STEP / length;
            self.stops_bullet(from.toward(to, share), eyes + (chest - eyes) * share)
        })
    }

    /// Шаг из from в to с учётом машин у тротуара: они не пускают, но дают пройти вдоль себя.
    pub fn slide(&self, from: Point, to: Point) -> Point {
        for still in self.field.stills.at(to) {
            let (along, aside) = still.place.ahead_and_aside(still.yaw, to);
            if along.abs() > STILL.0 || aside.abs() > STILL.1 {
                continue;
            }
            let (was_along, was_aside) = still.place.ahead_and_aside(still.yaw, from);
            let beside = was_aside.abs() >= STILL.1 - OUT;
            if was_along.abs() < STILL.0 - OUT && !beside {
                continue;
            }
            let (along, aside) = if beside {
                (along, was_aside.signum() * (STILL.1 + OUT))
            } else {
                (was_along.signum() * (STILL.0 + OUT), aside)
            };
            let (sin, cos) = still.yaw.sin_cos();
            return Point::new(
                still.place.x + sin * along + cos * aside,
                still.place.y + cos * along - sin * aside,
            );
        }
        to
    }
}
