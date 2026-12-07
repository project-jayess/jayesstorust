use std::collections::{BTreeSet, LinkedList};
use std::path::Path;

pub fn reverse_paths<'a>(paths: Option<&[Option<&'a Path>]>) -> LinkedList<Option<&'a Path>> {
    paths.into_iter().flatten().rev().copied().collect()
}

pub fn unique_paths(paths: Vec<BTreeSet<&Path>>) -> Vec<BTreeSet<&Path>> {
    paths
}

pub fn label_paths() -> Vec<&'static Path> {
    vec![Path::new("é"), Path::new("終")]
}
