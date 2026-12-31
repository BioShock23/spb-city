//! The native WebSocket server and browser/edge Wasm host execute this same state machine.
pub mod cabin;
mod road;
#[cfg(target_arch = "wasm32")]
mod wasm;
use road::Progress;
pub use road::Roads;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

pub const CAPACITY: usize = 6;
pub const RADIUS: f64 = 30.;
const BRIEFING: f64 = 15_000.;

#[derive(Clone, Copy, Deserialize, Serialize, Default)]
#[serde(default)]
struct Pose {
    x: f64,
    y: f64,
    height: f64,
    yaw: f64,
    vx: f64,
    vy: f64,
    spin: f64,
}

#[derive(Clone, Deserialize, Serialize)]
struct Point {
    x: f64,
    y: f64,
    label: String,
    #[serde(default)]
    grid: Vec<Pose>,
}

#[derive(Clone, Deserialize, Serialize)]
pub struct Course {
    start: Point,
    goal: Point,
}

#[derive(Deserialize)]
pub struct Catalog {
    starts: Vec<Point>,
    goals: Vec<Point>,
}
impl Catalog {
    pub fn from_goals(data: &[u8]) -> Option<Self> {
        let goals: Vec<Point> = serde_json::from_slice(data).ok()?;
        let starts: Vec<_> = goals.iter().filter(|p| p.grid.len() >= CAPACITY).cloned().collect();
        if starts.len() < 2 {
            return None;
        }
        Some(Self { starts, goals })
    }
    pub fn draw(&self, previous: Option<&Course>, roll: [f64; 2]) -> Option<Course> {
        let nth = |n: usize, v: f64| ((n as f64 * v) as usize).min(n.saturating_sub(1));
        let starts: Vec<_> = self
            .starts
            .iter()
            .filter(|p| previous.is_none_or(|old| old.start.label != p.label))
            .collect();
        let start = *starts.get(nth(starts.len(), roll[0]))?;
        let goals: Vec<_> = self
            .goals
            .iter()
            .filter(|p| {
                previous.is_none_or(|old| old.goal.label != p.label)
                    && (900.0..=4800.).contains(&(p.x - start.x).hypot(p.y - start.y))
            })
            .collect();
        let goal = *goals.get(nth(goals.len(), roll[1]))?;
        Some(Course {
            start: start.clone(),
            goal: goal.clone(),
        })
    }
}

#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Recovery {
    seq: u32,
    pose: Pose,
    resume_at: f64,
}

#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Pilot {
    id: u32,
    name: String,
    model: u8,
    ready: bool,
    loaded: bool,
    done: bool,
    slot: Option<Pose>,
    pose: Pose,
    safe: Pose,
    edge: Option<u32>,
    outside: f64,
    on_road: bool,
    last: f64,
    credit: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    recovery: Option<Recovery>,
}

#[derive(Default, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
enum Phase {
    #[default]
    Lobby,
    Loading,
    Countdown,
    Running,
    Results,
}

#[derive(Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Room {
    round: u32,
    phase: Phase,
    course: Option<Course>,
    start_at: Option<f64>,
    deadline: Option<f64>,
    places: Vec<Value>,
    players: Vec<Pilot>,
    last_frame: Option<f64>,
}
#[derive(Default)]
pub struct Change {
    pub tell: bool,
    pub frame: bool,
    pub notice: Option<&'static str>,
}

impl Room {
    pub fn len(&self) -> usize {
        self.players.len()
    }
    pub fn is_empty(&self) -> bool {
        self.players.is_empty()
    }
    pub fn ids(&self) -> impl Iterator<Item = u32> + '_ {
        self.players.iter().map(|p| p.id)
    }
    pub fn join(&mut self, id: u32, name: String) -> bool {
        if self.len() >= CAPACITY || self.ids().any(|i| i == id) {
            return false;
        }
        self.players.push(Pilot {
            id,
            name,
            ..Pilot::default()
        });
        true
    }
    fn reset(&mut self, phase: Phase) {
        self.phase = phase;
        self.start_at = None;
        self.deadline = None;
        self.last_frame = None;
        for p in &mut self.players {
            p.slot = None;
            p.done = false;
            p.loaded = false;
            p.ready = false;
            p.recovery = None;
        }
    }
    fn complete(&mut self, id: u32, now: f64, reason: Option<&str>) {
        let Some(p) = self
            .players
            .iter_mut()
            .find(|p| p.id == id && p.slot.is_some() && !p.done)
        else {
            return;
        };
        p.done = true;
        let mut row = json!({"id":id,"name":p.name});
        if let Some(reason) = reason {
            row["reason"] = json!(reason);
        } else {
            row["place"] = json!(1 + self.places.iter().filter(|v| v.get("place").is_some()).count());
            row["ms"] = json!((now - self.start_at.unwrap_or(now)).round().max(0.) as u64);
        }
        self.places.push(row);
    }
    pub fn leave(&mut self, id: u32, now: f64) {
        if self.phase == Phase::Running {
            self.complete(id, now, Some("left"));
        }
        self.players.retain(|p| p.id != id);
    }
    fn stage(&mut self, catalog: &Catalog, now: f64, solo: bool, roll: [f64; 2]) -> bool {
        let Some(course) = catalog.draw(self.course.as_ref(), roll) else {
            return false;
        };
        if self.players.is_empty() || self.len() > course.start.grid.len() {
            return false;
        }
        self.round += 1;
        self.phase = Phase::Loading;
        self.deadline = Some(now + if solo { 180000. } else { 45000. });
        self.places.clear();
        for (p, &at) in self.players.iter_mut().zip(&course.start.grid) {
            p.slot = Some(at);
            p.pose = at;
            p.safe = at;
            p.loaded = false;
            p.done = false;
            p.credit = 5.;
            p.edge = None;
            p.outside = 0.;
            p.on_road = true;
            p.recovery = None;
        }
        self.course = Some(course);
        true
    }
    fn advance(&mut self, now: f64, solo: bool, catalog: &Catalog, roll: [f64; 2]) -> bool {
        let minimum = if solo { 1 } else { 2 };
        let racers = self.players.iter().filter(|p| p.slot.is_some());
        let expired = self.deadline.is_some_and(|t| now >= t);
        match self.phase {
            Phase::Lobby | Phase::Results if self.len() >= minimum && self.players.iter().all(|p| p.ready) => {
                return self.stage(catalog, now, solo, roll);
            }
            Phase::Running if expired || racers.clone().all(|p| p.done) => {
                for id in self.players.iter().map(|p| p.id).collect::<Vec<_>>() {
                    self.complete(id, now, Some("timeout"));
                }
                self.reset(Phase::Results);
            }
            Phase::Loading | Phase::Countdown if racers.clone().count() < minimum || expired => {
                self.reset(Phase::Lobby)
            }
            Phase::Loading if racers.clone().all(|p| p.loaded) => {
                self.phase = Phase::Countdown;
                self.start_at = Some(now + BRIEFING);
                self.deadline = Some(now + BRIEFING + 600000.);
                for p in &mut self.players {
                    p.last = now + BRIEFING;
                }
            }
            Phase::Countdown if self.start_at.is_some_and(|t| now >= t) => self.phase = Phase::Running,
            _ => return false,
        }
        true
    }

    fn action(&mut self, id: u32, m: &Value, now: f64, roads: &Roads, change: &mut Change) {
        let Some(i) = self.players.iter().position(|p| p.id == id) else {
            return;
        };
        if m["round"].as_u64() != Some(self.round.into()) {
            return;
        }
        let kind = m["type"].as_str().unwrap_or("");
        if matches!(self.phase, Phase::Lobby | Phase::Results) {
            if kind == "ready" {
                let p = &mut self.players[i];
                if let Some(model) = m["model"].as_u64()
                    && model < cabin::MODELS.len() as u64
                {
                    p.model = model as u8;
                }
                p.ready = m["value"] == true;
                change.tell = true;
            }
            return;
        }
        let p = &mut self.players[i];
        if p.slot.is_none() || p.done {
            return;
        }
        if self.phase == Phase::Loading && kind == "loaded" && !p.loaded {
            if m["blocked"] == true {
                self.reset(Phase::Lobby);
                change.notice = Some("Старт занят. Выберите новую точку.");
            } else {
                p.loaded = true;
            }
            change.tell = true;
            return;
        }
        if self.phase != Phase::Running || kind != "move" {
            return;
        }
        if let Some(r) = p.recovery
            && (now < r.resume_at || m["ack"].as_u64() != Some(r.seq.into()))
        {
            return;
        }
        match road::drive(p, m, now, roads) {
            Progress::Invalid => self.complete(id, now, Some("invalid")),
            Progress::Recovered => {
                p.pose = p.safe;
                p.outside = 0.;
                p.edge = None;
                p.on_road = true;
                p.last = now + 800.;
                p.credit = 2.;
                p.recovery = Some(Recovery {
                    seq: p.recovery.map_or(1, |r| r.seq + 1),
                    resume_at: p.last,
                    pose: p.pose,
                });
            }
            Progress::Outside => return,
            Progress::Legal => {
                let goal = &self.course.as_ref().unwrap().goal;
                if (goal.x - p.pose.x).hypot(goal.y - p.pose.y) > RADIUS || (p.pose.height - 0.15).abs() > 2.5 {
                    return;
                }
                self.complete(id, now, None);
            }
        }
        change.tell = true;
    }
    pub fn process(
        &mut self,
        code: &str,
        now: f64,
        id: u32,
        m: &Value,
        world: (&Catalog, &Roads),
        roll: [f64; 2],
    ) -> Change {
        let (catalog, roads) = world;
        let solo = code == "SOLO";
        let mut change = Change::default();
        if matches!(self.phase, Phase::Countdown | Phase::Running) {
            change.tell = self.advance(now, solo, catalog, roll);
        }
        match m["type"].as_str().unwrap_or("") {
            "join" => change.tell = self.join(id, m["name"].as_str().unwrap_or("").chars().take(18).collect()),
            "leave" => {
                self.leave(id, now);
                change.tell = true;
            }
            "poll" | "tell" => change.tell = true,
            "tick" => {}
            _ => self.action(id, m, now, roads, &mut change),
        }
        change.tell |= self.advance(now, solo, catalog, roll);
        if matches!(self.phase, Phase::Countdown | Phase::Running)
            && (m["type"] == "tick" || m["type"] == "poll")
            && (self.last_frame.is_none_or(|t| now - t >= 50.) || m["type"] == "poll")
        {
            self.last_frame = Some(now);
            change.frame = true;
        }
        change
    }

    pub fn state(&self, code: &str, id: u32, now: f64) -> Value {
        let me = self.players.iter().find(|p| p.id == id).unwrap();
        let players: Vec<_> = self
            .players
            .iter()
            .map(|p| {
                json!({
                    "id":p.id,"name":p.name,"racing":p.slot.is_some(),"ready":p.ready,"done":p.done,
                    "loaded":p.loaded,"model":p.model
                })
            })
            .collect();
        let mut v = json!({"type":"state","code":code,"now":now,"phase":self.phase,"round":self.round,
            "players":players,"places":self.places,"slot":me.slot,"startAt":self.start_at,"deadline":self.deadline});
        if me.slot.is_some()
            && let Some(c) = &self.course
        {
            v["start"] = json!(c.start.label);
            if !me.done && matches!(self.phase, Phase::Countdown | Phase::Running) {
                let g = &c.goal;
                let a = c.start.grid[0];
                if self.phase == Phase::Countdown {
                    let b = if self.players.iter().filter(|p| p.slot.is_some()).count() > 1 {
                        c.start.grid[1]
                    } else {
                        a
                    };
                    v["origin"] = json!({"x":(a.x+b.x)*0.5,"y":(a.y+b.y)*0.5});
                }
                let seed = self.round.wrapping_mul(2654435761)
                    ^ ((g.x * 4. + 0.5).floor() as i32 as u32)
                    ^ ((g.y * 4. + 0.5).floor() as i32 as u32).wrapping_mul(65537);
                v["traffic"] = json!({"x":a.x,"y":a.y,"yaw":a.yaw,"seed":seed});
                v["goal"] = json!(g.label);
                v["finish"] = json!({"x":g.x,"y":g.y,"radius":RADIUS});
                if let Some(r) = me.recovery {
                    v["recovery"] = json!(r);
                }
            }
        }
        v
    }

    pub fn frame(&self, now: f64) -> Value {
        let cars: Vec<_> = self
            .players
            .iter()
            .filter(|p| p.slot.is_some() && !p.done)
            .map(|p| {
                let mut car = json!(p.pose);
                car["id"] = json!(p.id);
                car
            })
            .collect();
        json!({"type":"frame","now":now,"round":self.round,"cars":cars})
    }
    pub fn streaming(&self, id: u32) -> bool {
        matches!(self.phase, Phase::Countdown | Phase::Running) && self.active(id)
    }
    pub fn active(&self, id: u32) -> bool {
        self.players.iter().any(|p| p.id == id && p.slot.is_some())
    }
}
