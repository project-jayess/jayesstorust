use std::num::{Saturating, Wrapping};

pub fn arithmetic(
    left: &Wrapping<u8>,
    right: core::num::Saturating<u8>,
) -> (Wrapping<u8>, Saturating<u8>) {
    (*left + Wrapping(1), right + Saturating(1))
}

pub fn rows(values: &[Option<Wrapping<i16>>]) -> Vec<Option<Saturating<i16>>> {
    values
        .iter()
        .map(|item| item.map(|value| Saturating(value.0)))
        .collect()
}

pub fn wide() -> Wrapping<u128> {
    Wrapping(9_007_199_254_740_992)
}
