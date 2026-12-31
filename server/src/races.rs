//! A separate /race socket on the city server. A room serializes claims and
//! reports. Nobody holds its lock while waiting for the network.
use crate::random::Dice;
use axum::extract::ws::{Message, WebSocket};
use race_core::{CAPACITY, Catalog, Roads, Room};
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::sync::{Arc, Mutex, Weak};
use std::time::{Duration, Instant};
use tokio::time::{MissedTickBehavior, interval, timeout};

#[derive(Default)]
struct Table {
    next: u32,
    serial: u64,
    room: Room,
}

pub struct Pool {
    catalog: Catalog,
    roads: Roads,
    began: Instant,
    rooms: Mutex<BTreeMap<String, Weak<Mutex<Table>>>>,
}

impl Pool {
    #[cfg(feature = "embedded-race")]
    pub fn from_dist() -> Option<Arc<Self>> {
        Self::from_data(
            include_bytes!("../race-core/generated/practice.json"),
            include_bytes!("../race-core/generated/race-roads.bin"),
        )
    }

    #[cfg(not(feature = "embedded-race"))]
    pub fn from_dist() -> Option<Arc<Self>> {
        let path = std::env::var_os("RACE_DATA_DIR")
            .map(std::path::PathBuf::from)
            .or_else(|| {
                std::env::current_exe()
                    .ok()?
                    .parent()
                    .map(|p| p.join("race-data"))
                    .filter(|p| p.is_dir())
            })
            .unwrap_or_else(|| std::path::PathBuf::from("../client/dist"));
        Self::from_data(
            &std::fs::read(path.join("practice.json")).ok()?,
            &std::fs::read(path.join("race-roads.bin")).ok()?,
        )
    }

    fn from_data(goals: &[u8], index: &[u8]) -> Option<Arc<Self>> {
        let catalog = Catalog::from_goals(goals)?;
        let roads = Roads::from_bytes(index)?;
        Some(Arc::new(Self {
            catalog,
            roads,
            began: Instant::now(),
            rooms: Mutex::default(),
        }))
    }

    fn now(&self) -> f64 {
        self.began.elapsed().as_secs_f64() * 1000.
    }

    fn connect(self: &Arc<Self>, hello: &Value) -> Option<Driver> {
        let code = hello["code"].as_str()?;
        if hello["type"] != "join"
            || hello["version"] != 1
            || code == "SOLO"
            || !(3..=8).contains(&code.len())
            || !code.bytes().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
        {
            return None;
        }
        let table = {
            let mut list = self.rooms.lock().ok()?;
            list.retain(|_, r| r.strong_count() > 0);
            let entry = list.entry(code.into()).or_default();
            entry.upgrade().unwrap_or_else(|| {
                let table = Arc::new(Mutex::new(Table::default()));
                *entry = Arc::downgrade(&table);
                table
            })
        };
        let mut t = table.lock().ok()?;
        if t.room.len() >= CAPACITY {
            return None;
        }
        t.next = t.next.checked_add(1)?;
        let id = t.next;
        let name: String = hello["name"]
            .as_str()
            .unwrap_or("")
            .chars()
            .filter(|c| c.is_alphanumeric() || " _.-".contains(*c))
            .take(18)
            .collect();
        t.room.join(
            id,
            if name.trim().is_empty() {
                format!("Пилот {id}")
            } else {
                name
            },
        );
        t.serial += 1;
        drop(t);
        Some(Driver {
            table,
            id,
            code: code.into(),
            pool: self.clone(),
            seen: 0,
        })
    }
}

struct Driver {
    pool: Arc<Pool>,
    table: Arc<Mutex<Table>>,
    id: u32,
    code: String,
    seen: u64,
}
impl Drop for Driver {
    fn drop(&mut self) {
        if let Ok(mut t) = self.table.lock() {
            t.room.leave(self.id, self.pool.now());
            t.serial += 1;
        }
    }
}

impl Driver {
    fn update(&mut self, action: &Value, now: f64) -> Vec<Value> {
        let mut t = self.table.lock().unwrap();
        let kind = action["type"].as_str().unwrap_or("");
        if kind == "ping" {
            return vec![json!({"type":"pong","now":now,"sent":action["sent"]})];
        }
        if !matches!(kind, "ready" | "loaded" | "move" | "tick") {
            return vec![];
        }
        let mut dice = Dice::new(std::hash::BuildHasher::hash_one(
            &std::hash::RandomState::new(),
            (self.id, t.serial, now.to_bits()),
        ));
        let change = t.room.process(
            &self.code,
            now,
            self.id,
            action,
            (&self.pool.catalog, &self.pool.roads),
            [dice.share() as f64, dice.share() as f64],
        );
        if change.tell {
            t.serial += 1;
        }
        let mut out = vec![];
        if let Some(text) = change.notice {
            out.push(json!({"type":"notice","text":text}));
        }
        if self.seen != t.serial {
            out.push(t.room.state(&self.code, self.id, now));
            self.seen = t.serial;
        }
        if kind == "tick" && t.room.streaming(self.id) {
            out.push(t.room.frame(now));
        }
        out
    }
}

pub async fn serve(mut socket: WebSocket, pool: Arc<Pool>) {
    let Ok(Some(Ok(Message::Text(hello)))) = timeout(Duration::from_secs(5), socket.recv()).await else {
        return;
    };
    let Ok(hello) = serde_json::from_str::<Value>(&hello) else {
        return;
    };
    let Some(mut driver) = pool.connect(&hello) else {
        return;
    };
    let welcome = json!({"type":"welcome","id":driver.id,"now":pool.now()});
    if socket.send(Message::Text(welcome.to_string().into())).await.is_err() {
        return;
    }
    let mut timer = interval(Duration::from_millis(50));
    timer.set_missed_tick_behavior(MissedTickBehavior::Skip);
    let mut last = pool.now();
    let mut window = last;
    let mut count = 0;
    loop {
        let action = tokio::select! {
            _=timer.tick()=>{
                if pool.now()-last>15000. {break;}
                json!({"type":"tick"})
            },
            input=socket.recv()=>{
                let Some(Ok(message))=input else {break;};
                if matches!(message, Message::Ping(_) | Message::Pong(_)) {continue;}
                let Message::Text(text)=message else {break;};
                last=pool.now();
                if last-window>=1000. {window=last;count=0;}
                count+=1;
                if count>65{break;}
                let Ok(m)=serde_json::from_str::<Value>(&text) else {break;};
                if m["type"]=="tick"{continue;}
                m
            }
        };
        for m in driver.update(&action, pool.now()) {
            if !matches!(
                timeout(Duration::from_secs(2), socket.send(Message::Text(m.to_string().into()))).await,
                Ok(Ok(()))
            ) {
                return;
            }
        }
    }
}
