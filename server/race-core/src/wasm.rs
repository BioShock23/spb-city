//! A single Wasm instance owns its immutable catalog. The host persists opaque
//! room snapshots, never caller-provided positions or a second set of rules.
use super::*;
use std::cell::RefCell;

thread_local! {
    static DATA: RefCell<Vec<u8>> = const {RefCell::new(Vec::new())};
    static MAP: RefCell<Option<Roads>> = const {RefCell::new(None)};
    static COURSES: RefCell<Option<Catalog>> = const {RefCell::new(None)};
}

#[unsafe(no_mangle)]
pub extern "C" fn reserve(len: usize) -> *mut u8 {
    DATA.with_borrow_mut(|b| {
        b.resize(len, 0);
        b.as_mut_ptr()
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn output() -> *const u8 {
    DATA.with_borrow(|b| b.as_ptr())
}

#[derive(Deserialize)]
struct Request {
    #[serde(default)]
    save: Room,
    code: String,
    now: f64,
    id: u32,
    action: Value,
    roll: [f64; 2],
}

fn run(input: &[u8], catalog: &Catalog, roads: &Roads) -> Option<Value> {
    let Request {
        mut save,
        code,
        now,
        id,
        action,
        roll,
    } = serde_json::from_slice(input).ok()?;
    if action["type"] == "draw" {
        let previous = serde_json::from_value::<Course>(action["previous"].clone()).ok();
        return Some(json!(catalog.draw(previous.as_ref(), roll)));
    }
    let change = save.process(&code, now, id, &action, (catalog, roads), roll);
    let states: Vec<_> = if change.tell {
        save.ids().map(|p| json!([p, save.state(&code, p, now)])).collect()
    } else {
        vec![]
    };
    let frame = change.frame.then(|| save.frame(now));
    Some(json!({"save":save,"states":states,"notice":change.notice,"frame":frame}))
}

#[unsafe(no_mangle)]
pub extern "C" fn exchange(op: u32) -> usize {
    DATA.with_borrow_mut(|b| {
        let result = match op {
            0 => Roads::from_bytes(b).map(|roads| {
                MAP.set(Some(roads));
                json!(true)
            }),
            1 => serde_json::from_slice::<Catalog>(b).ok().map(|catalog| {
                COURSES.set(Some(catalog));
                json!(true)
            }),
            2 => COURSES.with_borrow(|c| MAP.with_borrow(|m| run(b, c.as_ref()?, m.as_ref()?))),
            3 => Some(json!({"models":cabin::MODELS,"volumes":cabin::VOLUMES,"count":cabin::COUNT,"capacity":CAPACITY,"radius":RADIUS})),
            _ => None,
        };
        b.clear();
        if let Some(value) = result {
            serde_json::to_writer(&mut *b, &value).unwrap();
        }
        b.len()
    })
}
