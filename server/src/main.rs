use std::io::IsTerminal;

use anyhow::{Context, Result};
use axum::serve::ListenerExt;
use spb_server::config::Config;
use spb_server::http::router;
use tokio::net::TcpListener;
#[cfg(unix)]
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
    #[cfg(unix)]
    let mut terminate = signal(SignalKind::terminate())?;
    #[cfg(unix)]
    let shutdown = terminate.recv();
    #[cfg(not(unix))]
    let shutdown = std::future::pending::<()>();
    tokio::select! {
        result = axum::serve(listener, router(&config)) => result?,
        _ = tokio::signal::ctrl_c() => {}
        _ = shutdown => {}
    }
    info!("сервер остановлен");
    Ok(())
}
