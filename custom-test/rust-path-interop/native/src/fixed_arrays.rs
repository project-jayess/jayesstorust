use std::path::{Path, PathBuf};

pub fn borrowed_pair<'a>(paths: Option<&[Option<&'a Path>; 2]>) -> [Option<&'a Path>; 2] {
    let [first, second] = paths.copied().unwrap_or([None, None]);
    [second, first]
}

pub fn owned_pairs(paths: Vec<[PathBuf; 2]>) -> Vec<[PathBuf; 2]> {
    paths
}

pub fn static_pair() -> [&'static Path; 2] {
    [Path::new("é"), Path::new("終")]
}
