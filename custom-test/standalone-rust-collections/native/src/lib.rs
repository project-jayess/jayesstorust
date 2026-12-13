pub fn totals(rows: Option<Vec<[i16; 2]>>) -> Vec<i16> {
    rows.into_iter()
        .flatten()
        .map(|[left, right]| left + right)
        .collect()
}

pub fn labels(prefix: &str, extras: Vec<Option<String>>) -> [Option<String>; 2] {
    [Some(prefix.to_owned()), extras.into_iter().flatten().next()]
}

pub fn borrowed(input: &str) -> Vec<&str> {
    vec![input]
}
