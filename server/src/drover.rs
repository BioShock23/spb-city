use std::convert::Infallible;
use std::net::SocketAddr;
use std::time::Duration;

use tokio::process::Command;
use tokio::time::sleep;
use tracing::{info, warn};

const PAUSE: Duration = Duration::from_secs(2);

/// Держит погонщика запущенным. Пока его нет, ботов ведут браузеры, поэтому сервер работает и без него.
pub async fn keep(program: String, address: SocketAddr) -> Infallible {
    loop {
        info!(program, "погонщик запускается");
        let ending = Command::new("node")
            .args(["--max-old-space-size=384", &program, &format!("ws://{address}/drive")])
            .kill_on_drop(true)
            .status()
            .await;
        warn!(?ending, "погонщик остановился");
        sleep(PAUSE).await;
    }
}
