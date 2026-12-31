//! Shared seat geometry. Metres, measured right/forward from the axle midpoint.
//! Crouched head and torso use their own volumes. They never enlarge a car's hull.
pub const MODELS: [[f32; 5]; 5] = [
    // front spacing / 2, rear spacing, front and rear row, cushion above tyres
    [0.36, 0.39, 0.19, -0.71, 0.42],
    [0.36, 0.40, 0.17, -0.73, 0.40],
    [0.40, 0.44, 0.16, -0.80, 0.40],
    [0.36, 0.40, 0.23, -0.60, 0.43],
    [0.36, 0.40, 0.19, -0.69, 0.41],
];
pub const COUNT: u8 = 5;

pub fn seat(model: u8, index: u8) -> Option<[f32; 3]> {
    let &[a, b, front, back, up] = MODELS.get(model as usize)?;
    let right = *[-a, a, -b, 0., b].get(index as usize)?;
    Some([right, if index < 2 { front } else { back }, up])
}

pub fn offset(model: u8, index: u8, yaw: f32) -> Option<[f32; 3]> {
    let [x, z, h] = seat(model, index)?;
    let (s, c) = yaw.sin_cos();
    Some([c * x + s * z, c * z - s * x, h - 0.10])
}

// Forward and vertical offsets from the cushion and radius, in metres.
// Keep these independent of the vehicle hull. The same three volumes are used
// in the browser's exit/contact query, in this order: head, chest, knees.
pub const VOLUMES: [[f32; 3]; 3] = [[0., 0.69, 0.122], [-0.035, 0.407, 0.16], [0.315, 0.12, 0.143]];

pub fn intersect(model: u8, a: u8, b: u8) -> bool {
    let (Some([x1, z1, _]), Some([x2, z2, _])) = (seat(model, a), seat(model, b)) else {
        return true;
    };
    VOLUMES.iter().any(|[z, h, r]| {
        VOLUMES
            .iter()
            .any(|[v, k, s]| (x1 - x2).powi(2) + (z1 + z - z2 - v).powi(2) + (h - k).powi(2) < (r + s).powi(2))
    })
}

pub fn available<I: IntoIterator<Item = (u32, u32, u8)>>(book: I, id: u32, owner: u32, model: u8, slot: u8) -> bool {
    if slot >= COUNT || model as usize >= MODELS.len() || (slot == 0 && owner != id) {
        return false;
    }
    let mut exists = false;
    for (peer, driver, seat) in book {
        if driver == owner && peer == driver {
            exists = true;
        }
        if peer != id && ((driver == owner && intersect(model, seat, slot)) || (driver == id && owner != id)) {
            return false;
        }
    }
    exists || slot == 0
}
