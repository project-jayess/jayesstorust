pub fn adjust(base: i16, amount: Option<u64>) -> i64 {
    i64::from(base) + amount.unwrap_or(0) as i64
}

pub fn append(mut prefix: String, tail: char) -> String {
    prefix.push(tail);
    prefix
}

pub fn check(enabled: bool) {
    assert!(enabled);
}

pub fn label(input: &str, enabled: bool) -> Option<&str> {
    enabled.then_some(input)
}

pub fn large() -> u128 {
    u128::MAX
}

pub fn precision(value: f32) -> f32 {
    value
}

pub fn ready() -> &'static str {
    "ready"
}
