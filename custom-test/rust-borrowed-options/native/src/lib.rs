use std::sync::OnceLock;

pub fn echo_text(value: &Option<String>) -> &Option<String> {
    value
}

pub fn inspect(value: Option<&Option<i16>>) -> (i16, Option<&Option<i16>>) {
    let code = match value {
        None => 0,
        Some(None) => 1,
        Some(Some(number)) => *number,
    };
    (code, value)
}

pub fn swap<'a>(rows: [&'a Option<Option<String>>; 2]) -> [&'a Option<Option<String>>; 2] {
    [rows[1], rows[0]]
}

pub fn cached() -> &'static Option<Option<String>> {
    static VALUE: OnceLock<Option<Option<String>>> = OnceLock::new();
    VALUE.get_or_init(|| Some(Some(String::from("cached"))))
}
