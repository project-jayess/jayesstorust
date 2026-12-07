use super::shared_layout as shapes;

pub mod sums;
pub use self::sums::from_parent as score_pair;

type Score = i16;
const COUNT: usize = 1;

pub fn sum(values: &shapes::ScorePair<self::Score, { self::COUNT + shapes::WIDTH }>) -> Score {
    values.iter().sum()
}
