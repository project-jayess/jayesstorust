use std::borrow::Cow;
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};

pub fn borrowed_paths<'a>(values: Option<&BTreeMap<&'a Path, i16>>) -> HashMap<&'a Path, i16> {
    values
        .into_iter()
        .flatten()
        .map(|(&path, &value)| (path, value + 2))
        .collect()
}

pub fn owned_paths(values: HashMap<Cow<'static, Path>, i16>) -> BTreeMap<PathBuf, i16> {
    values
        .into_iter()
        .map(|(path, value)| (path.into_owned(), value))
        .collect()
}

pub fn path_rows(values: Vec<Option<BTreeMap<&Path, i16>>>) -> Vec<Option<BTreeMap<&Path, i16>>> {
    values
}

pub fn static_keys() -> BTreeMap<&'static Path, i16> {
    BTreeMap::from([(Path::new("é"), 42)])
}
