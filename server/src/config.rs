use std::env;
use std::net::SocketAddr;
use std::str::FromStr;
use std::time::Duration;

use anyhow::{Context, Result, ensure};

use crate::world::Limits;

#[derive(Debug, Clone)]
pub struct Config {
    pub address: SocketAddr,
    pub origins: Vec<String>,
    pub limits: Limits,
    pub tick: Duration,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        let tick = read("TICK_MS", "50")?;
        ensure!((10..=1000).contains(&tick), "TICK_MS должен быть от 10 до 1000");
        let origins: String = read("ORIGINS", "https://nikitakaralius.github.io,http://localhost:5188")?;
        Ok(Self {
            address: read("ADDRESS", "127.0.0.1:5190")?,
            origins: origins.split(',').map(|origin| origin.trim().to_owned()).collect(),
            limits: Limits {
                players: read("MAX_PLAYERS", "200")?,
                neighbors: read("MAX_NEIGHBORS", "64")?,
                sight: read("SIGHT", "600")?,
            },
            tick: Duration::from_millis(tick),
        })
    }
}

fn read<T: FromStr>(name: &str, default: &str) -> Result<T>
where
    T::Err: std::error::Error + Send + Sync + 'static,
{
    let value = env::var(name).unwrap_or_else(|_| default.to_owned());
    value.parse().with_context(|| format!("{name}={value}"))
}
