pub fn record(value: &(String, (Option<i16>, Vec<u8>))) -> &(String, (Option<i16>, Vec<u8>)) {
    value
}

pub fn optional(value: Option<&(Box<str>, Vec<Option<i16>>)>) -> Option<&(Box<str>, Vec<Option<i16>>)> {
    value
}

pub fn items() -> Vec<Option<i16>> {
    vec![None, Some(42)]
}
