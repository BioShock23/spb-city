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
use crate::protocol::VERSION;

const LARGEST_MESSAGE: usize = 2048;
const SPARE_CONNECTIONS: usize = 50;

#[derive(Clone)]
struct Door {
    hub: Hub,
    races: Option<Arc<crate::races::Pool>>,
    origins: Arc<[String]>,
    places: Arc<Semaphore>,
}

pub fn router(config: &Config) -> Router {
    let door = Door {
        races: crate::races::Pool::from_dist(),
        hub: Hub::start(config.limits, config.tick, config.battle),
        origins: config.origins.clone().into(),
        places: Arc::new(Semaphore::new(config.limits.players + SPARE_CONNECTIONS)),
    };
    Router::new()
        .route("/health", get(health))
        .route("/play", any(play))
        .route("/race", any(race))
        .route("/race/health", get(race_health))
        .with_state(door)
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
            "{{\"online\":{},\"battles\":{},\"version\":{VERSION}}}\n",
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

// Pages must wait for the data as well as a compatible city protocol.
async fn race_health(State(door): State<Door>) -> StatusCode {
    if door.races.is_some() {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    }
}

async fn race(State(door): State<Door>, headers: HeaderMap, upgrade: WebSocketUpgrade) -> Response {
    if !door.welcomes(&headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let Some(pool) = door.races else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    let Ok(place) = door.places.clone().try_acquire_owned() else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    upgrade
        .max_message_size(LARGEST_MESSAGE)
        .max_frame_size(LARGEST_MESSAGE)
        .on_upgrade(async move |socket| {
            crate::races::serve(socket, pool).await;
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
