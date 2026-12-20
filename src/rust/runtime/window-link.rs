use crate::jayess_desktop_launch as desktop;
use std::{
    ffi::OsStr,
    fs::Metadata,
    path::{Path, PathBuf},
    process::Command,
    rc::Rc,
};

pub(crate) fn is_http(url: &str) -> bool {
    url.split_once("://").is_some_and(|(scheme, rest)| {
        !rest.is_empty()
            && (scheme.eq_ignore_ascii_case("http") || scheme.eq_ignore_ascii_case("https"))
    })
}

pub(crate) fn open_link(source: Rc<str>) -> bool {
    if is_http(&source) {
        return open_url(&source);
    }
    linked_path(&source).is_some_and(|(path, metadata)| {
        (metadata.is_file() || metadata.is_dir()) && desktop::open(path.as_os_str())
    })
}

fn open_url(url: &str) -> bool {
    if url
        .chars()
        .any(|ch| ch.is_control() || ch.is_whitespace() || matches!(ch, '"' | '\\'))
        || url
            .split_once("://")
            .is_some_and(|(_, rest)| rest.starts_with(['/', '?', '#']))
    {
        return false;
    }
    desktop::open(OsStr::new(url))
}

pub(crate) fn execute_link(source: Rc<str>) -> bool {
    let Some((path, metadata)) = linked_path(&source) else {
        return false;
    };
    metadata.is_file()
        && path
            .parent()
            .is_some_and(|directory| desktop::spawn(Command::new(&path).current_dir(directory)))
}

fn linked_path(source: &str) -> Option<(PathBuf, Metadata)> {
    let path = Path::new(source);
    if source.is_empty()
        || source.starts_with('#')
        || (!path.is_absolute() && source.contains("://"))
    {
        return None;
    }
    let path = if path.is_absolute() {
        path.to_owned()
    } else {
        std::env::current_exe().ok()?.parent()?.join(path)
    };
    if !path.is_absolute() {
        return None;
    }
    let metadata = path.metadata().ok()?;
    Some((path, metadata))
}
