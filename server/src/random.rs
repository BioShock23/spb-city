/// Случайность с зерном: одно и то же зерно всегда даёт один и тот же бой.
pub struct Dice(u64);

impl Dice {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }

    fn roll(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut mixed = self.0;
        mixed = (mixed ^ (mixed >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        mixed = (mixed ^ (mixed >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        mixed ^ (mixed >> 31)
    }

    /// Зерно для другой случайности.
    pub fn seed(&mut self) -> u64 {
        self.roll()
    }

    /// Число от 0 до 1, единица не выпадает.
    pub fn share(&mut self) -> f32 {
        (self.roll() >> 40) as f32 / (1_u64 << 24) as f32
    }

    pub fn between(&mut self, from: f32, to: f32) -> f32 {
        from + (to - from) * self.share()
    }

    pub fn happens(&mut self, share: f32) -> bool {
        self.share() < share
    }

    /// 1 или -1.
    pub fn side(&mut self) -> f32 {
        if self.happens(0.5) { -1.0 } else { 1.0 }
    }

    pub fn index(&mut self, count: usize) -> usize {
        (self.roll() % count.max(1) as u64) as usize
    }

    pub fn pick<T: Copy>(&mut self, options: &[T]) -> T {
        options[self.index(options.len())]
    }

    pub fn shuffle<T>(&mut self, items: &mut [T]) {
        for last in (1..items.len()).rev() {
            items.swap(last, self.index(last + 1));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn same_seed_repeats_and_shares_fill_the_range() {
        let rolls = |seed| {
            let mut dice = Dice::new(seed);
            Vec::from_iter((0..1000).map(|_| dice.share()))
        };
        let shares = rolls(7);
        assert_eq!(shares, rolls(7));
        assert_ne!(shares, rolls(8));
        assert!(shares.iter().all(|share| (0.0..1.0).contains(share)));
        assert!(shares.iter().any(|&share| share < 0.05) && shares.iter().any(|&share| share > 0.95));
    }

    #[test]
    fn shuffled_items_are_all_there() {
        let mut items = Vec::from_iter(0..50);
        Dice::new(1).shuffle(&mut items);
        assert_ne!(items, Vec::from_iter(0..50));
        items.sort();
        assert_eq!(items, Vec::from_iter(0..50));
    }
}
