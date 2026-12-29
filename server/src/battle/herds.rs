use crate::protocol::PlayerId;

/// Новый ведущий должен быть ближе прежнего хотя бы на столько, иначе бот прыгал бы между двумя людьми.
const CLOSER: f32 = 0.7;
const MARGIN: f32 = 10.0;

/// Человек, чей браузер может вести ботов.
#[derive(Debug, Clone, PartialEq)]
pub struct Shepherd {
    pub id: PlayerId,
    pub x: f32,
    pub y: f32,
    pub fit: Fit,
    pub bots: usize,
}

/// Кому поручать ботов в первую очередь. Молчит тот, у кого вкладка свёрнута: его боты стояли бы на месте.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Fit {
    Silent,
    Watching,
    Playing,
}

/// Кто поведёт бота, стоящего в точке place. None вместо точки: бот ещё в самолёте, где все одинаково близко.
pub fn choose(place: Option<(f32, f32)>, current: PlayerId, people: &[Shepherd]) -> Option<PlayerId> {
    let best = people.iter().map(|person| person.fit).max()?;
    let fit = Vec::from_iter(people.iter().filter(|person| person.fit == best));
    let keeper = fit.iter().find(|person| person.id == current);
    let Some((x, y)) = place else {
        let least = fit.iter().min_by_key(|person| person.bots);
        return keeper.or(least).map(|person| person.id);
    };
    let away = |person: &Shepherd| (person.x - x).hypot(person.y - y);
    let nearest = fit.iter().min_by(|a, b| away(a).total_cmp(&away(b)))?;
    match keeper {
        Some(keeper) if away(nearest) > away(keeper) * CLOSER || away(keeper) - away(nearest) < MARGIN => {
            Some(keeper.id)
        }
        _ => Some(nearest.id),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn person(id: PlayerId, x: f32, fit: Fit) -> Shepherd {
        Shepherd {
            id,
            x,
            y: 0.0,
            fit,
            bots: id.into(),
        }
    }

    #[test]
    fn bot_goes_to_the_nearest_but_changes_leader_only_for_a_much_closer_one() {
        // Arrange
        let at = |x| [person(1, 0.0, Fit::Playing), person(2, x, Fit::Playing)];
        let bot = Some((100.0, 0.0));

        // Act
        let chosen =
            [(0, 120.0), (1, 175.0), (1, 160.0), (2, 175.0)].map(|(current, x)| choose(bot, current, &at(x)).unwrap());

        // Assert
        assert_eq!(chosen, [2, 1, 2, 2]);
    }

    #[test]
    fn neighbors_do_not_steal_bots_over_a_few_steps() {
        let people = [person(1, 0.0, Fit::Playing), person(2, 6.0, Fit::Playing)];
        assert_eq!(choose(Some((7.0, 0.0)), 1, &people), Some(1));
    }

    #[test]
    fn playing_lead_before_watching_and_silent_come_last() {
        // Arrange
        let far = person(1, 900.0, Fit::Playing);
        let watching = person(2, 0.0, Fit::Watching);
        let silent = person(3, 0.0, Fit::Silent);
        let bot = Some((0.0, 0.0));

        // Act
        let chosen = [
            choose(bot, 2, &[far, watching.clone(), silent.clone()]),
            choose(bot, 3, &[watching, silent.clone()]),
            choose(bot, 0, &[silent]),
            choose(bot, 0, &[]),
        ];

        // Assert
        assert_eq!(chosen, [Some(1), Some(2), Some(3), None]);
    }

    #[test]
    fn passengers_are_shared_evenly_and_stay_with_their_leader() {
        let people = [person(5, 0.0, Fit::Playing), person(4, 900.0, Fit::Playing)];
        assert_eq!(choose(None, 0, &people), Some(4));
        assert_eq!(choose(None, 5, &people), Some(5));
    }
}
