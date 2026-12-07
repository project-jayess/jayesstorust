use std::cmp::Reverse;

pub fn optional(value: Reverse<Option<String>>) -> Reverse<Option<String>> {
    value
}

pub fn inspect(value: &core::cmp::Reverse<(String, i16)>) -> i16 {
    value.0 .1
}

pub fn static_pair() -> &'static Reverse<(f64, bool)> {
    static PAIR: Reverse<(f64, bool)> = Reverse((23.0, true));
    &PAIR
}

pub fn rows(mut values: Vec<Reverse<(String, i16)>>) -> Vec<Reverse<(String, i16)>> {
    values.sort();
    values
}
