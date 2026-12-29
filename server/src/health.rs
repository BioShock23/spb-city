const FULL: f32 = 100.0;
const REST: f64 = 5.0;
const HEALING: f64 = 22.0;
const DEATH_TIME: f64 = 3.0;
const SHIELD: f64 = 3.0;

/// Reviving: здоровье растёт само, погибший оживает, так в городе. Mortal: ни того, ни другого, так в бою.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Rules {
    Reviving,
    Mortal,
}

/// Те же правила, что в браузере: src/player/health/life.js.
pub struct Health {
    rules: Rules,
    value: f32,
    since: f64,
    fought_back: bool,
}

impl Health {
    pub fn new(rules: Rules) -> Self {
        Self {
            rules,
            value: FULL,
            since: 0.0,
            fought_back: false,
        }
    }

    pub fn level(&self, now: f64) -> f32 {
        if self.rules == Rules::Mortal {
            return self.value;
        }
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
        self.rules == Rules::Reviving && self.value <= 0.0 && !self.fought_back && self.calm(now) < DEATH_TIME + SHIELD
    }

    pub fn fight(&mut self) {
        self.fought_back = true;
    }

    pub fn lower(&mut self, left: f32, now: f64) {
        let level = self.level(now);
        if level > 0.0 && left < level {
            *self = Self {
                rules: self.rules,
                value: left.max(0.0),
                since: now,
                fought_back: false,
            };
        }
    }

    /// Аптечка. Мёртвому не поможет.
    pub fn raise(&mut self, amount: f32, now: f64) {
        let level = self.level(now);
        if level > 0.0 {
            self.value = (level + amount).min(FULL);
            self.since = now;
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
    fn mortal_neither_heals_nor_returns_but_can_be_raised() {
        // Arrange
        let mut health = Health::new(Rules::Mortal);
        health.lower(40.0, 0.0);
        let rested = health.level(1e6);

        // Act
        health.raise(30.0, 1e6);
        let raised = health.level(2e6);
        health.raise(90.0, 2e6);
        let whole = health.level(2e6);
        health.lower(0.0, 2e6);
        health.raise(50.0, 2e6);

        // Assert
        assert_eq!((rested, raised, whole), (40.0, 70.0, 100.0));
        assert!(!health.alive(9e6) && !health.shielded(2e6));
    }

    #[test]
    fn wound_heals_after_rest() {
        let mut health = Health::new(Rules::Reviving);
        health.lower(40.0, 1000.0);
        assert_eq!(health.level(6000.0), 40.0);
        assert_eq!(health.level(7000.0), 62.0);
        assert_eq!(health.level(60_000.0), 100.0);
    }

    #[test]
    fn health_is_only_lowered() {
        let mut health = Health::new(Rules::Reviving);
        health.lower(40.0, 0.0);
        health.lower(90.0, 1.0);
        assert_eq!(health.level(1.0), 40.0);
    }

    #[test]
    fn dead_returns_whole_and_shielded_until_he_shoots() {
        let mut health = Health::new(Rules::Reviving);
        health.lower(-5.0, 0.0);
        assert!(!health.alive(2900.0));
        health.lower(0.0, 2000.0);
        assert!(health.alive(3100.0) && health.shielded(3100.0) && !health.shielded(6100.0));
        health.fight();
        assert!(!health.shielded(3100.0));
    }
}
