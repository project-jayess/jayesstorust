use std::path::{Path, PathBuf as OwnedPath};

mod collections;
mod fixed_arrays;
mod iterators;
mod map_values;
mod maps;
mod os_strings;
mod wrappers;
pub use self::collections::{label_paths, reverse_paths, unique_paths};
pub use self::fixed_arrays::{borrowed_pair, owned_pairs, static_pair};
pub use self::iterators::{ancestors, components, invalid_parts, parts};
pub use self::map_values::{copy_paths, static_values, text_rows};
pub use self::maps::{borrowed_paths, owned_paths, path_rows, static_keys};
pub use self::os_strings::{
    borrow_os, boxed_os, cow_os, invalid_os, map_os, owned_os, shared_os, shared_wrappers,
};
pub use self::wrappers::{boxed, copy_on_write, ordered_paths, shared_paths};

pub fn echo(path: &Path) -> &Path {
    path
}

pub fn buffer_path(path: Option<&OwnedPath>) -> Option<&Path> {
    path.map(OwnedPath::as_path)
}

pub fn reverse(mut paths: Vec<Option<OwnedPath>>) -> Vec<Option<OwnedPath>> {
    paths.reverse();
    paths
}

pub fn static_path() -> &'static Path {
    Path::new("é")
}

pub fn invalid_path() -> Option<OwnedPath> {
    #[cfg(unix)]
    {
        use std::os::unix::ffi::OsStringExt;
        return Some(std::ffi::OsString::from_vec(vec![255]).into());
    }
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStringExt;
        return Some(std::ffi::OsString::from_wide(&[0xD800]).into());
    }
    #[cfg(not(any(unix, windows)))]
    None
}
