use std::sync::Arc;

use axum::Router;
use axum::extract::{State, WebSocketUpgrade};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{any, get};
use tokio::sync::Semaphore;

use crate::config::Config;
use crate::connection;
use crate::hub::Hub;

const LARGEST_MESSAGE: usize = 2048;
const SPARE_CONNECTIONS: usize = 50;

#[derive(Clone)]
struct Door {
    hub: Hub,
    origins: Arc<[String]>,
    places: Arc<Semaphore>,
}

/// Две двери одного сервера: play для людей и drive для погонщика, которую наружу не выставляют.
pub struct Doors {
    pub play: Router,
    pub drive: Router,
}

pub fn router(config: &Config) -> Router {
    doors(config).play
}

pub fn doors(config: &Config) -> Doors {
    let door = Door {
        hub: Hub::start(config.limits, config.tick, config.battle),
        origins: config.origins.clone().into(),
        places: Arc::new(Semaphore::new(config.limits.players + SPARE_CONNECTIONS)),
    };
    Doors {
        drive: Router::new().route("/drive", any(drive)).with_state(door.hub.clone()),
        play: Router::new()
            .route("/health", get(health))
            .route("/play", any(play))
            .with_state(door),
    }
}

async fn drive(State(hub): State<Hub>, upgrade: WebSocketUpgrade) -> Response {
    upgrade
        .max_message_size(LARGEST_MESSAGE)
        .max_frame_size(LARGEST_MESSAGE)
        .on_upgrade(|socket| connection::serve_drover(socket, hub))
}

async fn health(State(door): State<Door>) -> Response {
    let status = if door.hub.alive() {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };
    (
        status,
        [(header::CONTENT_TYPE, "application/json")],
        format!(
            "{{\"online\":{},\"battles\":{}}}\n",
            door.hub.online(),
            door.hub.battles()
        ),
    )
        .into_response()
}

async fn play(State(door): State<Door>, headers: HeaderMap, upgrade: WebSocketUpgrade) -> Response {
    if !door.welcomes(&headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let Ok(place) = door.places.clone().try_acquire_owned() else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    upgrade
        .max_message_size(LARGEST_MESSAGE)
        .max_frame_size(LARGEST_MESSAGE)
        .on_upgrade(async move |socket| {
            connection::serve(socket, door.hub).await;
            drop(place);
        })
}

impl Door {
    fn welcomes(&self, headers: &HeaderMap) -> bool {
        let Some(origin) = headers.get(header::ORIGIN) else {
            return true;
        };
        self.origins
            .iter()
            .any(|known| known == "*" || known.as_bytes() == origin.as_bytes())
    }
}
