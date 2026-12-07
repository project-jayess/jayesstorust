use std::iter::{Filter, FilterMap, Map};
use std::slice::Iter;
use std::sync::atomic::{AtomicUsize, Ordering};

static SCORES: [i16; 3] = [0, 19, 23];
static MAPPED_ROWS: AtomicUsize = AtomicUsize::new(0);

type Positives = Filter<Iter<'static, i16>, fn(&&i16) -> bool>;
type Mapping<I, F> = Map<I, F>;
type NullableScores = FilterMap<std::array::IntoIter<i16, 4>, fn(i16) -> Option<Option<i16>>>;

fn positive(value: &&i16) -> bool {
    **value > 0
}

fn row(value: &i16) -> (String, i16) {
    MAPPED_ROWS.fetch_add(1, Ordering::Relaxed);
    (value.to_string(), *value)
}

pub fn rows() -> Mapping<Positives, fn(&i16) -> (String, i16)> {
    SCORES.iter().filter(positive as fn(&&i16) -> bool).map(row)
}

pub fn mapped_rows() -> usize {
    MAPPED_ROWS.load(Ordering::Relaxed)
}

fn decode(value: i16) -> Option<Option<i16>> {
    match value {
        0 => None,
        -1 => Some(None),
        score => Some(Some(score)),
    }
}

pub fn nullable_scores() -> NullableScores {
    [0, 19, -1, 23].into_iter().filter_map(decode)
}
