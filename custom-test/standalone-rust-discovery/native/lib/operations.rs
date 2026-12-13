pub fn sum(left: i16, right: i16) -> i16 {
    left + right
}

pub fn borrow_text(input: &str) -> &str {
    input
}

pub mod nullable {
    pub fn lower(value: core::option::Option<char>) -> Option<char> {
        value.map(|letter| letter.to_ascii_lowercase())
    }
}
