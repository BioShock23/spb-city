use crate::wire::{Angle, choice, messages, record};

pub const VERSION: u16 = 1;

pub type PlayerId = u16;

choice!(Mode {
    Walk,
    Car,
    Boat,
    Skate,
    Tram,
    Fly,
    Wing,
    Sub
});
choice!(Reason { Version, Full });

record!(Motion {
    at: f64,
    mode: Mode,
    look: u8,
    x: f32,
    y: f32,
    height: f32,
    yaw: Angle,
    pitch: Angle,
    roll: Angle,
    steer: Angle,
    vx: f32,
    vy: f32,
    spin: f32,
});

record!(Hello {
    version: u16,
    name: String
});
record!(Ping { stamp: f64 });

record!(Person {
    id: PlayerId,
    name: String
});
record!(Welcome { id: PlayerId, time: f64, tick: u16, people: Vec<Person> });
record!(Left { id: PlayerId });
record!(Neighbor {
    id: PlayerId,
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
record!(Refused { reason: Reason });

messages!(ClientMessage {
    1 => Hello(Hello),
    2 => Move(Motion),
    3 => Ping(Ping),
});

messages!(ServerMessage {
    1 => Welcome(Welcome),
    2 => Joined(Person),
    3 => Left(Left),
    4 => Snapshot(Snapshot),
    5 => Overview(Overview),
    6 => Pong(Pong),
    7 => Refused(Refused),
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
