use crate::wire::{Angle, choice, messages, record};

pub const VERSION: u16 = 9;

pub type PlayerId = u16;

choice!(Mode {
    Walk,
    Car,
    Boat,
    Tram,
    Fly,
    Sub
});
choice!(Weapon {
    Empty,
    Rifle,
    Pistol,
    Shotgun,
    Beretta,
    Mp9,
    Apc9,
    Scar,
    Aa12,
    Mrad,
    Barrett
});
choice!(Reason { Version, Full });
choice!(Daytime {
    Dawn,
    Day,
    Dusk,
    Autumn,
    White,
    Night,
    Winter,
    Frost
});
choice!(Weather {
    Clear,
    Cloud,
    Rain,
    Storm,
    Fog,
    Snow,
    Aurora
});

record!(Motion {
    at: f64,
    mode: Mode,
    weapon: Weapon,
    x: f32,
    y: f32,
    height: f32,
    yaw: Angle,
    pitch: Angle,
    vx: f32,
    vy: f32,
    spin: f32,
});

record!(Hello {
    version: u16,
    name: String
});
record!(Ping { stamp: f64 });
record!(
    /// officer: 0, если попали в самого игрока, иначе номер полицейского из погони за ним.
    Ray {
        x: f32,
        y: f32,
        height: f32,
        target: PlayerId,
        officer: u8
    }
);
record!(Shot { weapon: Weapon, rays: Vec<Ray> });
record!(Harm { left: u8 });
record!(Wanted { stars: u8 });
record!(
    /// Клетка города, в которой стоит ящик: в каждой не больше одного, место в ней браузеры находят одинаково.
    Take { column: u16, row: u16 }
);
record!(Officer {
    number: u8,
    health: u8,
    motion: Motion
});
record!(Force { officers: Vec<Officer> });
record!(Reply { number: u8, ray: Ray });
record!(
    /// Толчок чужой машине. car: чем ударили, officer: во что. 0 означает машину самого игрока, иначе номер полицейской.
    Ram {
        car: u8,
        target: PlayerId,
        officer: u8,
        x: f32,
        y: f32,
        spin: f32
    }
);
record!(Scene {
    daytime: Daytime,
    weather: Weather,
    flooded: bool,
    raised: bool
});
record!(Change {
    scene: Scene,
    salute: bool
});

record!(Person {
    id: PlayerId,
    name: String
});
record!(City {
    by: PlayerId,
    scene: Scene,
    salute: f64
});
record!(
    /// Ящик открыл игрок by, новый появится во время until.
    Taken {
        column: u16,
        row: u16,
        by: PlayerId,
        until: f64
    }
);
record!(Welcome {
    id: PlayerId,
    time: f64,
    tick: u16,
    people: Vec<Person>,
    city: Vec<City>,
    crates: Vec<Taken>
});
record!(Left { id: PlayerId });
record!(Neighbor {
    id: PlayerId,
    health: u8,
    stars: u8,
    motion: Motion
});
record!(Snapshot { time: f64, neighbors: Vec<Neighbor> });
record!(Dot {
    id: PlayerId,
    mode: Mode,
    x: f32,
    y: f32
});
record!(Overview { dots: Vec<Dot> });
record!(Pong { stamp: f64, time: f64 });
record!(Fired { id: PlayerId, weapon: Weapon, rays: Vec<Ray> });
record!(Struck { by: PlayerId, left: u8 });
record!(Died {
    id: PlayerId,
    by: PlayerId,
    weapon: Weapon
});
record!(Patrol {
    id: PlayerId,
    officers: Vec<Officer>
});
record!(Replied {
    id: PlayerId,
    number: u8,
    ray: Ray
});
record!(Wounded {
    by: PlayerId,
    number: u8,
    damage: u8
});
record!(Rammed {
    by: PlayerId,
    car: u8,
    officer: u8,
    x: f32,
    y: f32,
    spin: f32
});
record!(Refused { reason: Reason });

messages!(ClientMessage {
    1 => Hello(Hello),
    2 => Move(Motion),
    3 => Ping(Ping),
    4 => Shoot(Shot),
    5 => Harm(Harm),
    6 => Change(Change),
    7 => Police(Force),
    8 => Reply(Reply),
    9 => Wanted(Wanted),
    10 => Ram(Ram),
    11 => Take(Take),
});

messages!(ServerMessage {
    1 => Welcome(Welcome),
    2 => Joined(Person),
    3 => Left(Left),
    4 => Snapshot(Snapshot),
    5 => Overview(Overview),
    6 => Pong(Pong),
    7 => Refused(Refused),
    8 => Fired(Fired),
    9 => Struck(Struck),
    10 => Died(Died),
    11 => City(City),
    12 => Police(Patrol),
    13 => Replied(Replied),
    14 => Wounded(Wounded),
    15 => Rammed(Rammed),
    16 => Taken(Taken),
});

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unknown_code_tail_and_cut_are_malformed() {
        let ping = ClientMessage::Ping(Ping { stamp: 5.0 }).encode();
        assert!(ClientMessage::decode(&ping).is_ok());
        assert!(ClientMessage::decode(&[ping.as_slice(), &[0]].concat()).is_err());
        assert!(ClientMessage::decode(&ping[..ping.len() - 1]).is_err());
        assert!(ClientMessage::decode(&[99]).is_err());
        assert!(ClientMessage::decode(&[]).is_err());
    }
}
