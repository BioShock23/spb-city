use crate::battle::bots::field::CELL;
use crate::battle::bots::ground::Ground;
use crate::battle::bots::point::Point;
use crate::protocol::Circle;

const STRAIGHT: u32 = 5;
const DIAGONAL: u32 = 7;
const RINGS: usize = DIAGONAL as usize + 1;
const NEVER: u32 = u32::MAX;

/// Дороги от любого места к середине нового круга, одни на всех ботов: волна расходится от цели понемногу.
pub struct Flow {
    far: Vec<u32>,
    rings: [Vec<u32>; RINGS],
    cost: u32,
    target: Option<Circle>,
}

impl Flow {
    pub fn new(ground: &Ground) -> Self {
        Self {
            far: vec![NEVER; ground.size()],
            rings: Default::default(),
            cost: 0,
            target: None,
        }
    }

    pub fn aim(&mut self, ground: &Ground, circle: &Circle) {
        if self.target.as_ref() == Some(circle) {
            return;
        }
        self.target = Some(circle.clone());
        self.far.fill(NEVER);
        self.rings.iter_mut().for_each(Vec::clear);
        self.cost = 0;
        if let Some(start) = ground.main_cell_near(circle.into()) {
            self.far[start] = 0;
            self.rings[0].push(start as u32);
        }
    }

    pub fn step(&mut self, ground: &Ground, cells: usize) {
        let (mut left, mut empty) = (cells, 0);
        while left > 0 && empty < RINGS {
            let Some(cell) = self.rings[self.cost as usize % RINGS].pop() else {
                empty += 1;
                self.cost += 1;
                continue;
            };
            empty = 0;
            if self.far[cell as usize] == self.cost {
                self.spread(ground, cell as usize);
                left -= 1;
            }
        }
    }

    fn spread(&mut self, ground: &Ground, cell: usize) {
        for (next, diagonal) in ground.neighbors(cell) {
            let length = self.cost + if diagonal { DIAGONAL } else { STRAIGHT };
            if self.far[next] > length {
                self.far[next] = length;
                self.rings[length as usize % RINGS].push(next as u32);
            }
        }
    }

    fn reached(&self, ground: &Ground, place: Point) -> Option<usize> {
        ground.open_cell_near(place).filter(|&cell| self.far[cell] < self.cost)
    }

    /// Сколько метров идти до середины круга. None, пока волна сюда не дошла.
    pub fn distance(&self, ground: &Ground, place: Point) -> Option<f32> {
        self.reached(ground, place)
            .map(|cell| self.far[cell] as f32 / STRAIGHT as f32 * CELL)
    }

    /// Дорога к середине круга, stop обрывает её раньше. None, пока волна не дошла.
    pub fn path(&self, ground: &Ground, from: Point, stop: impl Fn(Point) -> bool) -> Option<Vec<Point>> {
        let mut cell = self.reached(ground, from)?;
        let mut points = vec![ground.field.middle_of(cell)];
        while self.far[cell] > 0 {
            let nearer = ground
                .neighbors(cell)
                .map(|(next, _)| next)
                .min_by_key(|&next| self.far[next]);
            let Some(next) = nearer.filter(|&next| self.far[next] < self.far[cell]) else {
                break;
            };
            cell = next;
            let point = ground.field.middle_of(cell);
            points.push(point);
            if stop(point) {
                break;
            }
        }
        Some(ground.straighten(&points))
    }
}
