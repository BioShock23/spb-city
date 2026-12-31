//! HTTP upgrades and binary packets over private memory pipes. No port binding.
use futures_util::{SinkExt, StreamExt};
use serde_json::{Value, json};
use spb_server::{
    config::Config,
    http,
    protocol::{ClientMessage as C, Game, Hello, Mode, Motion, Seat, ServerMessage as S, Stance, VERSION, Weapon},
    wire::Angle,
};
use std::io;
use std::time::Duration;
use tokio::{io::DuplexStream, sync::mpsc, time::timeout};
use tokio_tungstenite::{WebSocketStream, client_async, tungstenite::Message};

struct Pipes(mpsc::Receiver<DuplexStream>);
impl axum::serve::Listener for Pipes {
    type Io = DuplexStream;
    type Addr = ();
    async fn accept(&mut self) -> (DuplexStream, ()) {
        match self.0.recv().await {
            Some(pipe) => (pipe, ()),
            None => std::future::pending().await,
        }
    }
    fn local_addr(&self) -> io::Result<()> {
        Ok(())
    }
}

type Client = WebSocketStream<DuplexStream>;
fn router() -> mpsc::Sender<DuplexStream> {
    let (tx, rx) = mpsc::channel(4);
    let router = http::router(&Config::from_env().unwrap());
    tokio::spawn(async move { axum::serve(Pipes(rx), router).await.unwrap() });
    tx
}
async fn connect(tx: &mpsc::Sender<DuplexStream>, path: &str) -> Client {
    let (a, b) = tokio::io::duplex(65536);
    tx.send(a).await.unwrap();
    let (s, response) = client_async(format!("ws://local.invalid/{path}"), b).await.unwrap();
    assert_eq!(response.status(), 101);
    s
}
async fn race_send(socket: &mut Client, v: Value) {
    socket.send(Message::Text(v.to_string().into())).await.unwrap();
}
async fn race_wait(socket: &mut Client, phase: &str) -> Value {
    timeout(Duration::from_secs(2), async {
        loop {
            let m = socket.next().await.unwrap().unwrap();
            let v: Value = serde_json::from_slice(&m.into_data()).unwrap();
            if v["phase"] == phase {
                return v;
            }
        }
    })
    .await
    .unwrap()
}
#[tokio::test]
#[cfg_attr(
    not(feature = "embedded-race"),
    ignore = "run after building the client and race data"
)]
async fn native_race_uses_real_city_data_and_one_car_per_player() {
    let tx = router();
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    let (mut probe, endpoint) = tokio::io::duplex(8192);
    tx.send(endpoint).await.unwrap();
    probe
        .write_all(b"GET /race/health HTTP/1.1\r\nHost: local.invalid\r\nConnection: close\r\n\r\n")
        .await
        .unwrap();
    let mut response = String::new();
    timeout(Duration::from_secs(2), probe.read_to_string(&mut response))
        .await
        .unwrap()
        .unwrap();
    assert!(response.starts_with("HTTP/1.1 204"), "{response}");
    let mut a = connect(&tx, "race").await;
    let mut b = connect(&tx, "race").await;
    for s in [&mut a, &mut b] {
        race_send(s, json!({"type":"join","code":"CITY","version":1})).await;
        race_wait(s, "lobby").await;
    }
    race_send(&mut b, json!({"type":"seat","round":0,"driver":1,"seat":1})).await;
    for s in [&mut a, &mut b] {
        race_send(s, json!({"type":"ready","round":0,"value":true,"model":2})).await;
    }
    let one = race_wait(&mut a, "loading").await;
    let two = race_wait(&mut b, "loading").await;
    assert_ne!(one["slot"], two["slot"]);
    assert!(one["goal"].is_null());
    for s in [&mut a, &mut b] {
        race_send(s, json!({"type":"loaded","round":1})).await;
    }
    let x = race_wait(&mut a, "countdown").await;
    let y = race_wait(&mut b, "countdown").await;
    assert_eq!(x["startAt"], y["startAt"]);
    assert_eq!(x["finish"], y["finish"]);
    assert!(x["finish"]["x"].is_number());
    assert_eq!(x["traffic"], y["traffic"]);
    assert!(
        x["players"]
            .as_array()
            .unwrap()
            .iter()
            .all(|p| p.get("seat").is_none() && p["model"] == 2)
    );
    b.close(None).await.unwrap();
    assert!(race_wait(&mut a, "lobby").await["slot"].is_null());
}
async fn send(socket: &mut Client, m: C) {
    socket.send(Message::Binary(m.encode().into())).await.unwrap();
}
async fn until(socket: &mut Client, ok: impl Fn(&S) -> bool) -> S {
    timeout(Duration::from_secs(2), async {
        loop {
            let m = socket.next().await.unwrap().unwrap();
            if let Message::Binary(b) = m {
                let decoded = S::decode(&b).unwrap();
                if ok(&decoded) {
                    return decoded;
                }
            }
        }
    })
    .await
    .unwrap()
}
#[tokio::test]
async fn city_socket_negotiates_and_releases_a_passenger() {
    let tx = router();
    let mut a = connect(&tx, "play").await;
    let mut b = connect(&tx, "play").await;
    let mut ids = vec![];
    for (s, name, mode) in [(&mut a, "A", Mode::Car), (&mut b, "B", Mode::Walk)] {
        send(
            s,
            C::Hello(Hello {
                version: VERSION,
                game: Game::City,
                name: name.into(),
                ticket: format!("crew1:{name}"),
            }),
        )
        .await;
        let S::Welcome(w) = until(s, |m| matches!(m, S::Welcome(_))).await else {
            unreachable!()
        };
        ids.push(w.id);
        send(
            s,
            C::Move(Motion {
                at: 0.,
                mode,
                stance: Stance::Stand,
                weapon: Weapon::Empty,
                x: 0.,
                y: 0.,
                height: 0.15,
                yaw: Angle(0.),
                pitch: Angle(0.),
                vx: 0.,
                vy: 0.,
                spin: 0.,
            }),
        )
        .await;
    }
    let seat = |seat| {
        C::Seat(Seat {
            driver: ids[0],
            seat,
            model: 4,
        })
    };
    send(&mut a, seat(0)).await;
    until(&mut b, |m| matches!(m,S::Seats(s) if s.rows.len()==1)).await;
    send(&mut b, seat(2)).await;
    for s in [&mut a, &mut b] {
        until(
            s,
            |m| matches!(m,S::Seats(book) if book.rows.len()==2 && book.rows.iter().any(|r|r.id==ids[1] && r.seat==2)),
        )
        .await;
    }
    // A seat claim cannot displace the current driver. Both clients see the
    // same empty wheel once the driver moves, then B takes over without exiting.
    send(&mut b, seat(0)).await;
    until(
        &mut b,
        |m| matches!(m, S::Seats(s) if s.rows.iter().any(|r| r.id==ids[0] && r.seat==0)),
    )
    .await;
    send(&mut a, seat(1)).await;
    for s in [&mut a, &mut b] {
        until(
            s,
            |m| matches!(m,S::Seats(book) if book.rows.len()==2 && book.rows.iter().all(|r|r.seat!=0)),
        )
        .await;
    }
    send(&mut b, seat(0)).await;
    for s in [&mut a, &mut b] {
        until(s,|m| matches!(m,S::Seats(book) if book.rows.len()==2 && book.rows.iter().all(|r|r.driver==ids[1] && r.seat==u8::from(r.id==ids[0])))).await;
    }
    a.close(None).await.unwrap();
    until(
        &mut b,
        |m| matches!(m,S::Seats(s) if s.rows.len()==1 && s.rows[0].seat==0),
    )
    .await;
}
