use std::borrow::Cow;
use std::collections::HashSet;
use std::path::Path;
use std::rc::Rc;
use std::sync::Arc;

pub fn boxed(path: Option<&Box<Path>>) -> Option<Box<Path>> {
    path.cloned()
}

pub fn copy_on_write<'a>(path: &'a Cow<'a, Path>) -> Cow<'a, Path> {
    Cow::Borrowed(path.as_ref())
}

pub fn shared_paths(paths: Vec<Option<Rc<Path>>>) -> Vec<Option<Arc<Path>>> {
    paths
        .into_iter()
        .map(|path| path.map(|p| Arc::from(p.as_ref())))
        .collect()
}

pub fn ordered_paths(paths: HashSet<Cow<'static, Path>>) -> HashSet<Cow<'static, Path>> {
    paths
}
