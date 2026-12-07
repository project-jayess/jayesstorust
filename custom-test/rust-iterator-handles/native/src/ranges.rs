use std::iter::Take;
use std::ops::{Range, RangeFrom, RangeInclusive};

pub fn exclusive(start: i16, end: i16) -> Range<i16> {
    start..end
}

pub fn characters(start: char, end: char) -> RangeInclusive<char> {
    start..=end
}

pub fn bounded(start: i16) -> Take<RangeFrom<i16>> {
    (start..).take(2)
}

pub fn wide() -> RangeInclusive<u64> {
    9_007_199_254_740_991..=9_007_199_254_740_992
}
