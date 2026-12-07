pub fn numbers(values: &[Option<f64>]) -> &[Option<f64>] {
    values
}

pub fn flags() -> Vec<bool> {
    vec![true, false]
}

pub fn optional_flags(values: Option<Vec<Option<bool>>>) -> Option<Vec<Option<bool>>> {
    values
}

pub fn static_numbers() -> &'static [Option<f64>] {
    &[None, Some(42.0)]
}

pub fn labels(values: &[Option<String>]) -> &[Option<String>] {
    values
}

pub fn borrowed_labels(values: Vec<Option<&str>>) -> Vec<Option<&str>> {
    values
}
