use std::collections::{BTreeMap, HashMap};
use std::path::Path;
use std::sync::OnceLock;

pub fn copy_paths<'a>(
    items: Option<&HashMap<&'a str, Option<&'a Path>>>,
) -> BTreeMap<&'a str, Option<&'a Path>> {
    items
        .into_iter()
        .flatten()
        .map(|(&key, &value)| (key, value))
        .collect()
}

pub fn text_rows(rows: Vec<Option<BTreeMap<String, &str>>>) -> Vec<Option<BTreeMap<String, &str>>> {
    rows
}

pub fn static_values() -> &'static BTreeMap<String, Option<&'static str>> {
    static TEXT: OnceLock<BTreeMap<String, Option<&'static str>>> = OnceLock::new();
    TEXT.get_or_init(|| BTreeMap::from([("label".to_owned(), Some("é"))]))
}
