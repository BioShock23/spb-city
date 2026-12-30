use std::net::SocketAddr;
use std::time::Duration;

use futures_util::{SinkExt, StreamExt};
use spb_server::battle::Settings;
use spb_server::config::Config;
use spb_server::http::{Doors, doors};
use spb_server::protocol::{
    Board, BotStep, ClientMessage, Game, Hello, Lead, Mode, Motion, Parked, Phase, PlayerId, Ray, Ready, Reason, Round,
    ServerMessage, Shot, Stance, VERSION, Weapon, Welcome,
};
use spb_server::wire::Angle;
use spb_server::world::Limits;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::time::timeout;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream, connect_async};

const PATIENCE: Duration = Duration::from_secs(5);

/// Сбор проходит за доли секунды, самолёт пролетает за полсекунды.
async fn start(players: usize, fighters: usize) -> SocketAddr {
    start_driven(players, fighters).await.0
}

/// Второй адрес для погонщика.
async fn start_driven(players: usize, fighters: usize) -> (SocketAddr, SocketAddr) {
    let private = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let drove = private.local_addr().unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap();
    let config = Config {
        address,
        origins: Vec::new(),
        limits: Limits {
            players,
            neighbors: 64,
            sight: 600.0,
        },
        tick: Duration::from_millis(10),
        battle: Settings {
            pace: 20.0,
            haste: 60.0,
            fighters,
        },
        drover: None,
        drove,
    };
    let Doors { play, drive } = doors(&config);
    tokio::spawn(async move { axum::serve(listener, play).await });
    tokio::spawn(async move { axum::serve(private, drive).await });
    (address, drove)
}

struct Client {
    socket: WebSocketStream<MaybeTlsStream<TcpStream>>,
    id: PlayerId,
}

impl Client {
    async fn greet(address: SocketAddr, game: Game) -> (Self, ServerMessage) {
        let mut client = Self::knock(format!("ws://{address}/play"), game).await;
        let answer = client.next().await;
        (client, answer)
    }

    async fn knock(url: String, game: Game) -> Self {
        let (socket, _) = connect_async(url).await.unwrap();
        let mut client = Self { socket, id: 0 };
        let hello = Hello {
            version: VERSION,
            name: String::new(),
            game,
        };
        client.send(ClientMessage::Hello(hello)).await;
        client
    }

    /// Погонщик: ждёт боя, поэтому приветствие приходит не сразу.
    async fn drover(drove: SocketAddr) -> Self {
        Self::knock(format!("ws://{drove}/drive"), Game::Battle).await
    }

    async fn welcome(&mut self) {
        self.find(|message| matches!(message, ServerMessage::Welcome(_)).then_some(()))
            .await;
    }

    async fn enter(address: SocketAddr, game: Game) -> (Self, Welcome) {
        let (mut client, ServerMessage::Welcome(welcome)) = Self::greet(address, game).await else {
            panic!("нет приветствия")
        };
        client.id = welcome.id;
        (client, welcome)
    }

    async fn battle(address: SocketAddr) -> Self {
        Self::enter(address, Game::Battle).await.0
    }

    async fn send(&mut self, message: ClientMessage) {
        let message = Message::Binary(message.encode().into());
        self.socket.send(message).await.unwrap();
    }

    async fn next(&mut self) -> ServerMessage {
        loop {
            let message = timeout(PATIENCE, self.socket.next()).await.expect("сервер молчит");
            if let Message::Binary(bytes) = message.expect("соединение закрыто").unwrap() {
                return ServerMessage::decode(&bytes).unwrap();
            }
        }
    }

    async fn find<T>(&mut self, pick: impl Fn(ServerMessage) -> Option<T>) -> T {
        loop {
            if let Some(found) = pick(self.next().await) {
                return found;
            }
        }
    }

    async fn round(&mut self, wanted: impl Fn(&Round) -> bool) -> Round {
        self.find(|message| match message {
            ServerMessage::Round(round) if wanted(&round) => Some(round),
            _ => None,
        })
        .await
    }

    async fn phase(&mut self, phase: Phase) -> Round {
        self.round(|round| round.phase == phase).await
    }

    async fn ready(&mut self) {
        self.send(ClientMessage::Ready(Ready { ready: true })).await;
    }

    async fn land(&mut self, x: f32, y: f32) {
        for mode in [Mode::Glide, Mode::Walk] {
            self.send(ClientMessage::Move(motion(mode, x, y))).await;
        }
    }

    async fn sees(&mut self, id: PlayerId, mode: Mode) {
        self.find(|message| match message {
            ServerMessage::Snapshot(snapshot) => snapshot
                .neighbors
                .iter()
                .any(|one| one.id == id && one.motion.mode == mode)
                .then_some(()),
            _ => None,
        })
        .await;
    }

    async fn shoot(&mut self, target: PlayerId) {
        let ray = Ray {
            x: 0.0,
            y: 0.0,
            height: 1.0,
            target,
            officer: 0,
        };
        let shot = Shot {
            weapon: Weapon::Barrett,
            quiet: false,
            rays: vec![ray],
        };
        self.send(ClientMessage::Shoot(shot)).await;
    }

    async fn place(&mut self, player: PlayerId) -> (u8, u8) {
        self.find(|message| match message {
            ServerMessage::Placed(placed) if placed.id == player => Some((placed.place, placed.kills)),
            _ => None,
        })
        .await
    }

    async fn herd(&mut self, count: usize) -> Vec<PlayerId> {
        self.find(|message| match message {
            ServerMessage::Herd(herd) if herd.bots.len() == count => {
                Some(herd.bots.into_iter().map(|bot| bot.id).collect())
            }
            _ => None,
        })
        .await
    }

    async fn cars(&mut self) -> Vec<Parked> {
        self.find(|message| match message {
            ServerMessage::Cars(cars) => Some(cars.cars),
            _ => None,
        })
        .await
    }
}

fn motion(mode: Mode, x: f32, y: f32) -> Motion {
    Motion {
        at: 0.0,
        mode,
        stance: Stance::Stand,
        weapon: Weapon::Empty,
        x,
        y,
        height: 0.15,
        yaw: Angle(0.0),
        pitch: Angle(0.0),
        vx: 0.0,
        vy: 0.0,
        spin: 0.0,
    }
}

async fn health(address: SocketAddr) -> String {
    let mut stream = TcpStream::connect(address).await.unwrap();
    let request = b"GET /health HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n";
    stream.write_all(request).await.unwrap();
    let mut answer = String::new();
    stream.read_to_string(&mut answer).await.unwrap();
    answer.lines().last().unwrap().to_owned()
}

#[tokio::test]
async fn battle_goes_from_gathering_to_the_winner() {
    // Arrange
    let address = start(10, 2).await;
    let mut first = Client::battle(address).await;
    let mut second = Client::battle(address).await;
    let gathering = second.phase(Phase::Gathering).await;
    let camp = gathering.camp;

    // Act
    first.ready().await;
    second.ready().await;
    let flight = first.phase(Phase::Flight).await;
    second.phase(Phase::Flight).await;
    first.land(camp.x, camp.y).await;
    second.land(camp.x + 10.0, camp.y).await;
    first.sees(second.id, Mode::Walk).await;
    first.shoot(second.id).await;
    let (loser, winner) = (second.place(second.id).await, second.place(first.id).await);
    let over = second.phase(Phase::Over).await;

    // Assert
    assert_eq!((gathering.fighters, gathering.waiting), (2, 2));
    assert_eq!((flight.fighters, flight.left), (2, 2));
    assert_eq!((loser, winner), ((2, 0), (1, 1)));
    assert_eq!((over.left, over.fighters), (1, 2));
}

#[tokio::test]
async fn full_or_started_battle_sends_newcomers_to_the_next_one() {
    // Arrange
    let address = start(10, 2).await;
    let (_town, _) = Client::enter(address, Game::City).await;

    // Act
    let (mut first, alone) = Client::enter(address, Game::Battle).await;
    let (second, together) = Client::enter(address, Game::Battle).await;
    let (mut third, crowded_out) = Client::enter(address, Game::Battle).await;
    third.ready().await;
    third.phase(Phase::Flight).await;
    let (fourth, late) = Client::enter(address, Game::Battle).await;
    let busy = health(address).await;
    drop((second, third, fourth));
    first
        .find(|message| matches!(message, ServerMessage::Left(_)).then_some(()))
        .await;
    tokio::time::sleep(Duration::from_millis(100)).await;

    // Assert
    let company = [alone, together, crowded_out, late].map(|welcome| welcome.people.len());
    assert_eq!(company, [0, 1, 0, 0]);
    assert_eq!(busy, r#"{"online":5,"battles":3}"#);
    assert_eq!(health(address).await, r#"{"online":2,"battles":1}"#);
}

#[tokio::test]
async fn crowd_limit_is_one_for_all_rooms() {
    let address = start(2, 20).await;
    let (_town, _) = Client::enter(address, Game::City).await;
    let _fighter = Client::battle(address).await;
    for game in [Game::City, Game::Battle] {
        let (_, answer) = Client::greet(address, game).await;
        assert!(matches!(answer, ServerMessage::Refused(refused) if refused.reason == Reason::Full));
    }
}

#[tokio::test]
async fn bots_of_the_leaver_are_led_by_the_one_who_stays() {
    // Arrange
    let address = start(10, 20).await;
    let mut first = Client::battle(address).await;
    let mut second = Client::battle(address).await;
    first.ready().await;
    second.ready().await;
    first.herd(9).await;
    second.herd(9).await;
    let leaver = first.id;

    // Act
    drop(first);
    let place = second.place(leaver).await;
    let bots = second.herd(18).await;
    let step = |mode| {
        ClientMessage::Lead(Lead {
            bots: bots
                .iter()
                .map(|&id| BotStep {
                    id,
                    motion: motion(mode, 0.0, 0.0),
                })
                .collect(),
        })
    };
    second.send(ClientMessage::Move(motion(Mode::Glide, 5.0, 0.0))).await;
    second.send(step(Mode::Glide)).await;

    // Assert
    assert_eq!(place, (20, 0));
    second.sees(bots[17], Mode::Glide).await;
}

#[tokio::test]
async fn drover_leads_every_bot_and_everyone_sees_them_move() {
    // Arrange
    let (address, drove) = start_driven(10, 20).await;
    let mut drover = Client::drover(drove).await;
    let mut person = Client::battle(address).await;
    drover.welcome().await;

    // Act
    person.ready().await;
    let bots = drover.herd(19).await;
    let steps = bots.iter().map(|&id| BotStep {
        id,
        motion: motion(Mode::Glide, 0.0, 0.0),
    });
    drover.send(ClientMessage::Lead(Lead { bots: steps.collect() })).await;
    person.send(ClientMessage::Move(motion(Mode::Glide, 5.0, 0.0))).await;

    // Assert
    person.sees(bots[18], Mode::Glide).await;
    drover.sees(person.id, Mode::Glide).await;
    assert_eq!(health(address).await, "{\"online\":1,\"battles\":1}");
}

#[tokio::test]
async fn lost_drover_gives_bots_to_people_and_the_next_one_takes_them_back() {
    // Arrange
    let (address, drove) = start_driven(10, 20).await;
    let mut drover = Client::drover(drove).await;
    let mut person = Client::battle(address).await;
    drover.welcome().await;
    person.ready().await;
    drover.herd(19).await;

    // Act
    drop(drover);
    person.herd(19).await;
    let mut next = Client::drover(drove).await;

    // Assert
    next.herd(19).await;
    person.herd(0).await;
}

#[tokio::test]
async fn battle_without_people_closes_and_frees_the_drover() {
    // Arrange
    let (address, drove) = start_driven(10, 20).await;
    let mut drover = Client::drover(drove).await;
    let person = Client::battle(address).await;
    drover.welcome().await;

    // Act
    drop(person);
    let farewell = timeout(PATIENCE, async {
        while let Some(Ok(message)) = drover.socket.next().await {
            if message.is_close() {
                return;
            }
        }
    })
    .await;

    // Assert
    assert!(farewell.is_ok());
    assert_eq!(health(address).await, "{\"online\":0,\"battles\":0}");
}

/// Место боя случайное, а в тесных машин нет.
async fn battle_with_cars() -> (SocketAddr, Client, Parked) {
    loop {
        let address = start(10, 3).await;
        let mut client = Client::battle(address).await;
        if let Some(car) = client.cars().await.into_iter().next() {
            return (address, client, car);
        }
    }
}

#[tokio::test]
async fn car_goes_to_the_first_who_boards_it() {
    // Arrange
    let (address, mut first, car) = battle_with_cars().await;
    let mut second = Client::battle(address).await;
    second.cars().await;
    first.ready().await;
    second.ready().await;
    for client in [&mut first, &mut second] {
        client.phase(Phase::Flight).await;
        client.land(car.x + 2.0, car.y).await;
    }
    first.sees(second.id, Mode::Walk).await;
    let board = || ClientMessage::Board(Board { number: car.number });

    // Act
    first.send(board()).await;
    let taken = second.cars().await;
    second.send(board()).await;
    let refused = second.cars().await;
    let driver = first.id;
    drop(first);
    let left = second.cars().await;

    // Assert
    assert_eq!((taken[0].number, taken[0].driver), (car.number, driver));
    assert_eq!(refused, taken);
    assert_eq!((left[0].driver, left[0].x), (0, car.x));
}
