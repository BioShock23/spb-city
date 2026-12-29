const FULL: f32 = 100.0;
const REST: f64 = 5.0;
const HEALING: f64 = 22.0;
const DEATH_TIME: f64 = 3.0;
const SHIELD: f64 = 3.0;

/// Те же правила, что в браузере: src/player/health/life.js.
pub struct Health {
    value: f32,
    since: f64,
    fought_back: bool,
}

impl Default for Health {
    fn default() -> Self {
        Self {
            value: FULL,
            since: 0.0,
            fought_back: false,
        }
    }
}

impl Health {
    pub fn level(&self, now: f64) -> f32 {
        let calm = self.calm(now);
        if self.value <= 0.0 {
            return if calm < DEATH_TIME { 0.0 } else { FULL };
        }
        (self.value + ((calm - REST).max(0.0) * HEALING) as f32).min(FULL)
    }

    pub fn alive(&self, now: f64) -> bool {
        self.level(now) > 0.0
    }

    pub fn shielded(&self, now: f64) -> bool {
        self.value <= 0.0 && !self.fought_back && self.calm(now) < DEATH_TIME + SHIELD
    }

    pub fn fight(&mut self) {
        self.fought_back = true;
    }

    pub fn lower(&mut self, left: f32, now: f64) {
        let level = self.level(now);
        if level > 0.0 && left < level {
            *self = Self {
                value: left.max(0.0),
                since: now,
                fought_back: false,
            };
        }
    }

    fn calm(&self, now: f64) -> f64 {
        (now - self.since) / 1000.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wound_heals_after_rest() {
        let mut health = Health::default();
        health.lower(40.0, 1000.0);
        assert_eq!(health.level(6000.0), 40.0);
        assert_eq!(health.level(7000.0), 62.0);
        assert_eq!(health.level(60_000.0), 100.0);
    }

    #[test]
    fn health_is_only_lowered() {
        let mut health = Health::default();
        health.lower(40.0, 0.0);
        health.lower(90.0, 1.0);
        assert_eq!(health.level(1.0), 40.0);
    }

    #[test]
    fn dead_returns_whole_and_shielded_until_he_shoots() {
        let mut health = Health::default();
        health.lower(-5.0, 0.0);
        assert!(!health.alive(2900.0));
        health.lower(0.0, 2000.0);
        assert!(health.alive(3100.0) && health.shielded(3100.0) && !health.shielded(6100.0));
        health.fight();
        assert!(!health.shielded(3100.0));
    }
}
