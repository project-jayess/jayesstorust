#[cfg(feature = "unused")]
compile_error!("The consuming project disabled default features");

#[cfg(feature = "left")]
pub fn left() -> f64 {
    19.0
}

#[cfg(feature = "right")]
pub fn right() -> i16 {
    23
}
