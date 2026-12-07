use std::error::Error;
use std::ffi::{CString, NulError};
use std::path::{Path, StripPrefixError};
use std::rc::Rc;
use std::sync::{Arc, OnceLock};

pub fn shared_error(fail: bool) -> Result<i16, Arc<dyn Error + Send + Sync>> {
    if fail {
        Err(Arc::new(std::io::Error::other("shared error")))
    } else {
        Ok(42)
    }
}

pub fn local_error() -> Result<i16, Rc<dyn Error>> {
    Err(Rc::new(std::io::Error::other("local error")))
}

pub fn borrowed_error(fail: bool) -> Result<i16, &'static (dyn Error + Sync)> {
    static ERROR: OnceLock<std::io::Error> = OnceLock::new();
    if fail {
        Err(ERROR.get_or_init(|| std::io::Error::other("borrowed error")))
    } else {
        Ok(42)
    }
}

pub fn trim<'a>(path: &'a Path, prefix: &Path) -> Result<&'a Path, StripPrefixError> {
    path.strip_prefix(prefix)
}

pub fn c_text(text: &str) -> Result<CString, NulError> {
    CString::new(text)
}
