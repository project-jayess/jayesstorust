pub fn scalar(value: Option<char>) -> Option<char> {
    value
}

pub fn fixed(values: &[char; 2]) -> &[char; 2] {
    values
}

pub fn sequence(values: &[Option<char>]) -> Box<[Option<char>]> {
    values.into()
}
