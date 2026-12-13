export function runtime_native_scalars() {
  return `
const MAX_SAFE_INTEGER: i128 = 9_007_199_254_740_991;

pub fn native_integer(value: &V) -> i128 {
    let value = number(value);
    if value.fract() != 0.0 || value.abs() > MAX_SAFE_INTEGER as f64 {
        fault("Rust integer argument requires a safe whole number");
    }
    value as i128
}

pub fn native_signed(value: i128) -> V {
    if !(-MAX_SAFE_INTEGER..=MAX_SAFE_INTEGER).contains(&value) {
        fault("Rust integer result exceeds Jayess safe integer range");
    }
    V::Number(value as f64)
}

pub fn native_unsigned(value: u128) -> V {
    if value > MAX_SAFE_INTEGER as u128 { fault("Rust integer result exceeds Jayess safe integer range"); }
    V::Number(value as f64)
}

pub fn native_bool(value: &V) -> bool {
    match value { V::Bool(value) => *value, _ => fault("Expected a boolean") }
}

pub fn native_char(value: &V) -> char {
    let mut chars = text(value).chars();
    match (chars.next(), chars.next()) {
        (Some(value), None) => value,
        _ => fault("Rust char argument requires one Unicode scalar value"),
    }
}

`;
}
