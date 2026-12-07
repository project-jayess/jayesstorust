use std::collections::{BTreeMap, HashMap};
use std::sync::OnceLock;

pub fn increment<'a>(values: &BTreeMap<&'a str, i16>) -> BTreeMap<&'a str, i16> {
    values.iter().map(|(&key, value)| (key, value + 1)).collect()
}

pub fn optional(values: Option<&HashMap<&str, i16>>) -> i16 {
    values.and_then(|entries| entries.get("終")).copied().unwrap_or(0)
}

pub fn offset(input: (Option<&BTreeMap<&str, i16>>, i16)) -> i16 {
    input.0.and_then(|entries| entries.get("é")).copied().unwrap_or(0) + input.1
}

pub fn labels() -> &'static BTreeMap<&'static str, i16> {
    static LABELS: OnceLock<BTreeMap<&'static str, i16>> = OnceLock::new();
    LABELS.get_or_init(|| BTreeMap::from([("é", 19), ("終", 23)]))
}
