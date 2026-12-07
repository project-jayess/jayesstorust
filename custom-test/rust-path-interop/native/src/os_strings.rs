use std::borrow::Cow;
use std::collections::BTreeMap;
use std::ffi::{OsStr, OsString as OwnedText};
use std::rc::Rc;
use std::sync::Arc;

pub fn borrow_os<'a>(input: &[Option<&'a OsStr>]) -> Vec<Option<&'a OsStr>> {
    input.iter().rev().copied().collect()
}

pub fn owned_os(mut values: Vec<OwnedText>) -> Vec<OwnedText> {
    values.reverse();
    values
}

pub fn shared_os(input: Option<&OwnedText>) -> Option<&OsStr> {
    input.map(OwnedText::as_os_str)
}

pub fn invalid_os() -> Option<OwnedText> {
    super::invalid_path().map(std::path::PathBuf::into_os_string)
}

pub fn map_os(values: BTreeMap<OwnedText, &OsStr>) -> BTreeMap<OwnedText, &OsStr> {
    values
}

pub fn boxed_os(input: Option<&Box<OsStr>>) -> Option<Box<OsStr>> {
    input.cloned()
}

pub fn cow_os<'a>(input: &'a Cow<'a, OsStr>) -> Cow<'a, OsStr> {
    Cow::Borrowed(input.as_ref())
}

pub fn shared_wrappers(values: Vec<Option<Rc<OsStr>>>) -> Vec<Option<Arc<OsStr>>> {
    values
        .into_iter()
        .map(|value| value.map(|text| Arc::from(text.as_ref())))
        .collect()
}
