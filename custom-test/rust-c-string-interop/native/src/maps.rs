use std::collections::{BTreeMap, HashMap};
use std::ffi::{CStr, OsString};
use std::path::PathBuf;

pub fn stored_entries<'a>(
    items: Option<&BTreeMap<&'a CStr, Option<&'a PathBuf>>>,
) -> HashMap<&'a CStr, Option<&'a PathBuf>> {
    items
        .into_iter()
        .flatten()
        .map(|(&key, &value)| (key, value))
        .collect()
}

pub fn mixed_rows<'a>(
    items: Vec<Option<BTreeMap<&'a str, &'a OsString>>>,
) -> Vec<Option<BTreeMap<&'a str, &'a OsString>>> {
    items
}
