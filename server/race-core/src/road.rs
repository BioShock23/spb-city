use crate::Pose;
use serde::Deserialize;
use serde_json::Value;

pub struct Roads(Vec<u32>);
struct Surface {
    edge: u32,
    clearance: f64,
    dx: f64,
    dy: f64,
}

impl Roads {
    pub fn from_bytes(bytes: &[u8]) -> Option<Self> {
        let v: Vec<_> = bytes
            .as_chunks::<4>()
            .0
            .iter()
            .copied()
            .map(u32::from_le_bytes)
            .collect();
        if !bytes.len().is_multiple_of(4)
            || v.len() < 102403
            || v[0] != 0x524f4144
            || v[1] as usize >= v.len()
            || v[1] < 102403
            || !(v.len() - v[1] as usize).is_multiple_of(5)
            || v[2] != 102403
            || v[102402] != v[1]
            || v[2..=102402].windows(2).any(|p| p[0] > p[1])
            || v[102403..v[1] as usize]
                .iter()
                .any(|&i| i < v[1] || i as usize + 4 >= v.len() || (i - v[1]) % 5 != 0)
        {
            return None;
        }
        Some(Self(v))
    }
    fn surface(&self, x: f64, y: f64, z: f64) -> Option<Surface> {
        let cell = |v: f64| (v / 128.).floor() + 160.;
        let (col, row) = (cell(x), cell(y));
        if !(0.0..320.).contains(&col) || !(0.0..320.).contains(&row) {
            return None;
        }
        let i = 2 + col as usize + 320 * row as usize;
        let v = &self.0;
        let mut hit = None;
        let mut score = f64::NEG_INFINITY;
        for &idx in &v[v[i] as usize..v[i + 1] as usize] {
            let n = idx as usize;
            let (ax, ay) = (x - (v[n] as i32 as f64) / 100., y - (v[n + 1] as i32 as f64) / 100.);
            let lo = |v: u32| v as i16 as f64;
            let hi = |v: u32| (v >> 16) as i16 as f64;
            let (dx, dy) = (lo(v[n + 2]) / 10., hi(v[n + 2]) / 10.);
            let len = dx * dx + dy * dy;
            if len == 0. {
                continue;
            }
            let t = ((ax * dx + ay * dy) / len).clamp(0., 1.);
            let width = (v[n + 4] & 65535) as f64 / 200.;
            let d2 = (ax - t * dx).powi(2) + (ay - t * dy).powi(2);
            if d2 > width * width {
                continue;
            }
            let height = ((1. - t) * lo(v[n + 3]) + t * hi(v[n + 3])) / 100. + 0.15;
            let rise = (height - z).abs();
            let clearance = width - d2.sqrt();
            if rise > 1.3 || clearance - 3. * rise <= score {
                continue;
            }
            score = clearance - 3. * rise;
            hit = Some(Surface {
                edge: v[n + 4] >> 16,
                clearance,
                dx,
                dy,
            });
        }
        hit
    }
}

#[derive(Deserialize)]
struct Report {
    mode: String,
    x: f64,
    y: f64,
    height: f64,
    yaw: f64,
    vx: f64,
    vy: f64,
    spin: f64,
    #[serde(default)]
    via: Vec<[f64; 3]>,
}

pub enum Progress {
    Invalid,
    Recovered,
    Outside,
    Legal,
}

pub fn drive(p: &mut crate::Pilot, m: &Value, now: f64, roads: &Roads) -> Progress {
    let Ok(input) = serde_json::from_value::<Report>(m.clone()) else {
        return Progress::Invalid;
    };
    if input.mode != "car" || input.via.len() > 10 || input.spin.abs() > 20. || input.vx.hypot(input.vy) > 65. {
        return Progress::Invalid;
    }
    let dt = (now - p.last).max(0.);
    let mut budget = (p.credit + dt * 0.060).min(42.);
    let mut path = vec![[p.pose.x, p.pose.y, p.pose.height]];
    for [x, y, z] in input.via.into_iter().chain([[input.x, input.y, input.height]]) {
        let [a, b, c] = *path.last().unwrap();
        budget -= (x - a).hypot(y - b).hypot(z - c);
        if budget < -1e-8 || z.abs() > 85. || (z - p.pose.height).abs() > 3. + dt * 0.015 {
            return Progress::Invalid;
        }
        path.push([x, y, z]);
    }
    p.credit = budget;
    p.last = now;
    let (sin, cos) = input.yaw.sin_cos();
    if p.edge.is_none() {
        p.edge = roads.surface(p.pose.x, p.pose.y, p.pose.height).map(|r| r.edge);
    }
    for step in path.windows(2) {
        let [a, b, c] = step[0];
        let [dx, dy, dz] = [step[1][0] - a, step[1][1] - b, step[1][2] - c];
        let length = dx.hypot(dy);
        let count = (length / 0.4).ceil().max(1.) as u32;
        for i in 1..=count {
            let t = i as f64 / count as f64;
            let (x, y, height) = (a + t * dx, b + t * dy, c + t * dz);
            let Some(s) = roads.surface(x, y, height) else {
                p.outside += length / count as f64;
                p.on_road = false;
                if p.outside > 3. {
                    return Progress::Recovered;
                }
                continue;
            };
            if p.outside > 0. && p.edge != Some(s.edge) {
                return Progress::Recovered;
            }
            p.on_road = true;
            p.edge = Some(s.edge);
            p.outside = 0.;
            if s.clearance >= 1.05 || (x - p.safe.x).hypot(y - p.safe.y) > 5. {
                let d = if s.dx * sin + s.dy * cos < 0. { -1. } else { 1. };
                p.safe = Pose {
                    x,
                    y,
                    height,
                    yaw: (d * s.dx).atan2(d * s.dy),
                    ..Pose::default()
                };
            }
        }
    }
    p.pose = Pose {
        x: input.x,
        y: input.y,
        height: input.height,
        yaw: input.yaw,
        vx: input.vx,
        vy: input.vy,
        spin: input.spin,
    };
    if p.on_road { Progress::Legal } else { Progress::Outside }
}
