pub fn count(value: Option<&i16>) -> Option<&i16> {
    value
}

pub fn scalar(value: &char) -> &char {
    value
}

pub fn enabled() -> &'static bool {
    &true
}

pub fn wide() -> &'static u128 {
    &u128::MAX
}
