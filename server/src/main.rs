use std::io::IsTerminal;

use anyhow::{Context, Result};
use axum::serve::ListenerExt;
use spb_server::config::Config;
use spb_server::drover;
use spb_server::http::{Doors, doors};
use tokio::net::TcpListener;
use tokio::signal::unix::{SignalKind, signal};
use tracing::{info, warn};

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_target(false)
        .with_ansi(std::io::stdout().is_terminal())
        .init();
    let config = Config::from_env()?;
    let listener = TcpListener::bind(config.address)
        .await
        .with_context(|| format!("не занять {}", config.address))?;
    info!(address = %config.address, players = config.limits.players, "сервер готов");
    let listener = listener.tap_io(|stream| {
        if let Err(error) = stream.set_nodelay(true) {
            warn!(%error, "не выключить задержку отправки");
        }
    });
    let Doors { play, drive } = doors(&config);
    if let Some(program) = config.drover {
        let private = TcpListener::bind(config.drove)
            .await
            .with_context(|| format!("не занять {}", config.drove))?;
        tokio::spawn(async move { axum::serve(private, drive).await });
        tokio::spawn(drover::keep(program, config.drove));
    }
    let mut terminate = signal(SignalKind::terminate())?;
    tokio::select! {
        result = axum::serve(listener, play) => result?,
        _ = tokio::signal::ctrl_c() => {}
        _ = terminate.recv() => {}
    }
    info!("сервер остановлен");
    Ok(())
}
