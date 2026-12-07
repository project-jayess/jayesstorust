use std::num::{NonZero, NonZeroI16, NonZeroU8, NonZeroU64};

pub fn pair(left: &NonZeroI16, right: core::num::NonZero<u8>) -> (NonZeroI16, NonZeroU8) {
    (*left, right)
}

pub fn rows(values: &[Option<NonZeroI16>]) -> Vec<Option<NonZeroI16>> {
    values.to_vec()
}

pub fn array(values: [NonZero<u8>; 2]) -> [NonZeroU8; 2] {
    values
}

pub fn oversized() -> Option<NonZeroU64> {
    NonZeroU64::new(9_007_199_254_740_992)
}
