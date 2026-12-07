pub fn echo(pair: (i128, u128)) -> (i128, u128) {
    pair
}

pub fn optional(items: Box<[Option<i128>]>) -> Box<[Option<i128>]> {
    items
}

pub fn overflow_unsigned() -> u128 {
    u128::MAX
}

pub fn overflow_signed() -> i128 {
    i128::MIN
}
