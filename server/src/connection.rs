use std::time::Duration;

use axum::body::Bytes;
use axum::extract::ws::{CloseFrame, Message, WebSocket, close_code};
use futures_util::stream::{SplitSink, SplitStream};
use futures_util::{SinkExt, StreamExt};
use tokio::time::{Instant, interval, timeout};
use tracing::info;

use crate::hub::{Door, Entrance, Hub, Inbox, Visit};
use crate::protocol::{ClientMessage, Hello, Reason, Refused, ServerMessage, VERSION};

const HELLO: u8 = 1;
const GREETING: Duration = Duration::from_secs(5);
const HEARTBEAT: Duration = Duration::from_secs(10);
const SILENCE: Duration = Duration::from_secs(30);
const STUCK: Duration = Duration::from_secs(10);
const FAREWELL: Duration = Duration::from_secs(2);
/// Сколько сообщений в секунду и сколько разом можно прислать.
const RATE: f64 = 90.0;
const BURST: f64 = 200.0;

pub async fn serve(mut socket: WebSocket, hub: Hub) {
    let Some(Hello { name, game, ticket, .. }) = greet(&mut socket).await else {
        return;
    };
    let Some(Entrance {
        door,
        visit,
        back,
        inbox,
    }) = hub.join(name, game, ticket).await
    else {
        return refuse(&mut socket, Reason::Full).await;
    };
    let id = visit.id;
    info!(id, ?game, back, online = hub.online(), "вошёл");
    let (mut sink, mut stream) = socket.split();
    let ending = tokio::select! {
        ending = listen(&mut stream, &door, visit) => ending,
        ending = speak(&mut sink, inbox) => lost(ending),
    };
    if ending.lost {
        door.lose(visit).await;
    } else {
        door.leave(visit).await;
    }
    let _ = timeout(FAREWELL, say_goodbye(sink, stream)).await;
    info!(id, ending = ending.why, lost = ending.lost, "вышел");
}

/// lost: пропала связь, и игрок может вернуться. Иначе он ушёл сам или его выгнали.
struct Ending {
    why: &'static str,
    lost: bool,
}

const fn left(why: &'static str) -> Ending {
    Ending { why, lost: false }
}

const fn lost(why: &'static str) -> Ending {
    Ending { why, lost: true }
}

/// Игра закрывает соединение этим кодом, только когда игрок уходит, а браузер, когда закрывают страницу.
fn is_farewell(frame: Option<&CloseFrame>) -> bool {
    frame.is_some_and(|frame| [close_code::NORMAL, close_code::AWAY].contains(&frame.code))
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

async fn listen(stream: &mut SplitStream<WebSocket>, door: &Door, visit: Visit) -> Ending {
    let mut allowance = Allowance::new(Instant::now());
    loop {
        let message = match timeout(SILENCE, stream.next()).await {
            Err(_) => return lost("молчит"),
            Ok(Some(Ok(Message::Close(frame)))) if is_farewell(frame.as_ref()) => return left("ушёл"),
            Ok(None | Some(Err(_)) | Some(Ok(Message::Close(_)))) => return lost("соединение закрыто"),
            Ok(Some(Ok(message))) => message,
        };
        if !allowance.spend(Instant::now()) {
            return left("слишком много сообщений");
        }
        match message {
            Message::Binary(bytes) => match ClientMessage::decode(&bytes) {
                Ok(message) => door.receive(visit, message).await,
                Err(_) => return left("непонятное сообщение"),
            },
            Message::Text(_) => return left("непонятное сообщение"),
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

struct Allowance {
    left: f64,
    since: Instant,
}

impl Allowance {
    fn new(now: Instant) -> Self {
        Self {
            left: BURST,
            since: now,
        }
    }

    fn spend(&mut self, now: Instant) -> bool {
        self.left = (self.left + (now - self.since).as_secs_f64() * RATE).min(BURST) - 1.0;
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
        let mut allowance = Allowance::new(start);
        assert!((0..200).all(|_| allowance.spend(start)));
        assert!(!allowance.spend(start));
        assert!(allowance.spend(start + Duration::from_secs(1)));
    }

    #[test]
    fn allowance_never_ends_at_normal_pace() {
        let start = Instant::now();
        let mut allowance = Allowance::new(start);
        assert!((0..10_000).all(|step| allowance.spend(start + Duration::from_millis(step * 20))));
    }
}
