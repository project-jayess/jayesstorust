mod shared;

pub use self::shared::{borrowed_error, c_text, local_error, shared_error, trim};

pub fn io(mode: f64) -> std::io::Result<Option<f64>> {
    if mode < 0.0 {
        Err(std::io::Error::other("io failed"))
    } else {
        Ok((mode > 0.0).then_some(19.0))
    }
}

pub fn nested(fail: bool) -> (f64, Result<f64, Box<str>>) {
    (1.0, if fail { Err("boxed text".into()) } else { Ok(22.0) })
}

pub fn boxed(fail: bool) -> Result<f64, Box<dyn core::error::Error + Sync + Send + 'static>> {
    if fail { Err("boxed error".into()) } else { Ok(42.0) }
}

pub fn parse_score(text: &str) -> Result<i16, std::num::ParseIntError> {
    text.parse()
}

pub fn format_status(fail: bool) -> core::fmt::Result {
    if fail { Err(core::fmt::Error) } else { Ok(()) }
}

pub fn borrowed(fail: bool) -> &'static core::result::Result<(String, Vec<u8>), String> {
    static OK: std::sync::OnceLock<Result<(String, Vec<u8>), String>> = std::sync::OnceLock::new();
    static ERR: std::sync::OnceLock<Result<(String, Vec<u8>), String>> = std::sync::OnceLock::new();
    if fail {
        ERR.get_or_init(|| Err("borrowed error".into()))
    } else {
        OK.get_or_init(|| Ok(("ready".into(), vec![42])))
    }
}
