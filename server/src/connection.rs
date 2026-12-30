use std::time::Duration;

use axum::body::Bytes;
use axum::extract::ws::{Message, WebSocket};
use futures_util::stream::{SplitSink, SplitStream};
use futures_util::{SinkExt, StreamExt};
use tokio::time::{Instant, interval, timeout};
use tracing::info;

use crate::hub::{Door, Entrance, Hub, Inbox};
use crate::protocol::{ClientMessage, Game, Hello, PlayerId, Reason, Refused, ServerMessage, VERSION};

const HELLO: u8 = 1;
const GREETING: Duration = Duration::from_secs(5);
const HEARTBEAT: Duration = Duration::from_secs(10);
const SILENCE: Duration = Duration::from_secs(30);
const STUCK: Duration = Duration::from_secs(10);
const FAREWELL: Duration = Duration::from_secs(2);
/// Сколько сообщений в секунду и сколько разом можно прислать. В бою больше: браузер говорит и за своих ботов.
const CITY_PACE: Pace = Pace {
    rate: 90.0,
    burst: 200.0,
};
const BATTLE_PACE: Pace = Pace {
    rate: 300.0,
    burst: 600.0,
};

pub async fn serve(mut socket: WebSocket, hub: Hub) {
    let Some(Hello { name, game, .. }) = greet(&mut socket).await else {
        return;
    };
    let Some(Entrance { door, id, inbox }) = hub.join(name, game).await else {
        return refuse(&mut socket, Reason::Full).await;
    };
    let pace = match game {
        Game::City => CITY_PACE,
        Game::Battle => BATTLE_PACE,
    };
    info!(id, ?game, online = hub.online(), "вошёл");
    let (mut sink, mut stream) = socket.split();
    let ending = tokio::select! {
        ending = listen(&mut stream, &door, id, pace) => ending,
        ending = speak(&mut sink, inbox) => ending,
    };
    door.leave(id).await;
    let _ = timeout(FAREWELL, say_goodbye(sink, stream)).await;
    info!(id, ending, "вышел");
}

/// Погонщик ждёт боя, ведёт его ботов до конца и приходит за следующим.
pub async fn serve_drover(mut socket: WebSocket, hub: Hub) {
    if greet(&mut socket).await.is_none() {
        return;
    }
    let (mut sink, mut stream) = socket.split();
    let entrance = tokio::select! {
        entrance = hub.drive() => entrance,
        _ = stream.next() => None,
    };
    let Some(Entrance { door, id, inbox }) = entrance else {
        return;
    };
    info!("погонщик взял бой");
    let ending = tokio::select! {
        ending = listen(&mut stream, &door, id, BATTLE_PACE) => ending,
        ending = speak(&mut sink, inbox) => ending,
    };
    door.leave(id).await;
    hub.offer(door);
    let _ = timeout(FAREWELL, say_goodbye(sink, stream)).await;
    info!(ending, "погонщик отпустил бой");
}

async fn greet(socket: &mut WebSocket) -> Option<Hello> {
    let Ok(Some(Ok(Message::Binary(bytes)))) = timeout(GREETING, socket.recv()).await else {
        return None;
    };
    if version_of(&bytes).is_some_and(|version| version != VERSION) {
        refuse(socket, Reason::Version).await;
        return None;
    }
    match ClientMessage::decode(&bytes) {
        Ok(ClientMessage::Hello(hello)) => Some(hello),
        _ => None,
    }
}

/// Версия в приветствии стоит первой и читается, даже если остальное у старого браузера устроено иначе.
fn version_of(bytes: &[u8]) -> Option<u16> {
    match *bytes {
        [HELLO, low, high, ..] => Some(u16::from_le_bytes([low, high])),
        _ => None,
    }
}

async fn refuse(socket: &mut WebSocket, reason: Reason) {
    let refusal = ServerMessage::Refused(Refused { reason }).encode();
    let _ = timeout(STUCK, async {
        socket.send(Message::Binary(refusal.into())).await?;
        socket.send(Message::Close(None)).await
    })
    .await;
}

async fn say_goodbye(mut sink: SplitSink<WebSocket, Message>, mut stream: SplitStream<WebSocket>) {
    let _ = sink.send(Message::Close(None)).await;
    while let Some(Ok(_)) = stream.next().await {}
}

async fn listen(stream: &mut SplitStream<WebSocket>, door: &Door, id: PlayerId, pace: Pace) -> &'static str {
    let mut allowance = Allowance::new(pace, Instant::now());
    loop {
        let message = match timeout(SILENCE, stream.next()).await {
            Err(_) => return "молчит",
            Ok(None | Some(Err(_)) | Some(Ok(Message::Close(_)))) => return "соединение закрыто",
            Ok(Some(Ok(message))) => message,
        };
        if !allowance.spend(Instant::now()) {
            return "слишком много сообщений";
        }
        match message {
            Message::Binary(bytes) => match ClientMessage::decode(&bytes) {
                Ok(message) => door.receive(id, message).await,
                Err(_) => return "непонятное сообщение",
            },
            Message::Text(_) => return "непонятное сообщение",
            _ => {}
        }
    }
}

async fn speak(sink: &mut SplitSink<WebSocket, Message>, mut inbox: Inbox) -> &'static str {
    let mut heartbeat = interval(HEARTBEAT);
    loop {
        let message = tokio::select! {
            biased;
            event = inbox.events.recv() => match event {
                Some(bytes) => Message::Binary(bytes),
                None => return "не успевает читать",
            },
            Ok(()) = inbox.snapshot.changed() => Message::Binary(inbox.snapshot.borrow_and_update().clone()),
            Ok(()) = inbox.overview.changed() => Message::Binary(inbox.overview.borrow_and_update().clone()),
            _ = heartbeat.tick() => Message::Ping(Bytes::new()),
        };
        if !matches!(timeout(STUCK, sink.send(message)).await, Ok(Ok(()))) {
            return "не принимает данные";
        }
    }
}

#[derive(Clone, Copy)]
struct Pace {
    rate: f64,
    burst: f64,
}

struct Allowance {
    pace: Pace,
    left: f64,
    since: Instant,
}

impl Allowance {
    fn new(pace: Pace, now: Instant) -> Self {
        Self {
            pace,
            left: pace.burst,
            since: now,
        }
    }

    fn spend(&mut self, now: Instant) -> bool {
        self.left = (self.left + (now - self.since).as_secs_f64() * self.pace.rate).min(self.pace.burst) - 1.0;
        self.since = now;
        self.left >= 0.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allowance_runs_out_on_flood_and_returns_with_time() {
        let start = Instant::now();
        let mut allowance = Allowance::new(CITY_PACE, start);
        assert!((0..200).all(|_| allowance.spend(start)));
        assert!(!allowance.spend(start));
        assert!(allowance.spend(start + Duration::from_secs(1)));
    }

    #[test]
    fn allowance_never_ends_at_normal_pace() {
        let start = Instant::now();
        let mut allowance = Allowance::new(CITY_PACE, start);
        assert!((0..10_000).all(|step| allowance.spend(start + Duration::from_millis(step * 20))));
    }
}
