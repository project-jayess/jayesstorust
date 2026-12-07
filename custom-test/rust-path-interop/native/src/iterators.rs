use std::iter::Rev;
use std::path::{Ancestors, Components, Iter, Path, PathBuf};
use std::sync::OnceLock;

pub fn parts() -> Iter<'static> {
    Path::new("é/終").iter()
}

pub fn components() -> Rev<Components<'static>> {
    Path::new("é/終").components().rev()
}

pub fn ancestors() -> Ancestors<'static> {
    Path::new("é/終").ancestors()
}

pub fn invalid_parts() -> Option<Iter<'static>> {
    static PATH: OnceLock<Option<PathBuf>> = OnceLock::new();
    PATH.get_or_init(super::invalid_path)
        .as_deref()
        .map(Path::iter)
}
