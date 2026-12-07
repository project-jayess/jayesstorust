pub fn echo(labels: &[String; 2]) -> &[String; 2] {
    labels
}

pub fn optional(values: Option<&[f64; 2]>) -> Option<&[f64; 2]> {
    values
}

pub fn labels() -> &'static [&'static str; 2] {
    &["é", "終"]
}

pub fn matches(input: &[&str; 2]) -> bool {
    input == labels()
}
