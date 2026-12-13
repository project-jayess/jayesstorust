#[path = "operations.rs"]
mod calculations;

use self::calculations as arithmetic;
pub use arithmetic::{borrow_text as echo, sum as add};
pub use calculations::nullable::*;

pub fn unsupported(values: Vec<&str>) -> usize {
    values.len()
}

#[cfg(feature = "extra")]
pub fn conditional() -> f64 {
    42.0
}
