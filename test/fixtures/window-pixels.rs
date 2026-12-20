#[path = "window_pixels.rs"]
mod window_pixels;

use std::{cell::RefCell, rc::Rc};
use window_pixels::{draw, Pixels};

#[test]
fn rgba_is_scaled_and_blended_over_black() {
    let bytes = Rc::new(RefCell::new(vec![255, 0, 0, 255, 0, 0, 255, 128]));
    let source = Pixels::new(bytes.clone(), 2.0, 1.0).unwrap();
    let snapshot = source.snapshot().unwrap();
    bytes.borrow_mut()[0] = 0;

    let mut target = [0; 8];
    draw(&mut target, 4, 2, Some(&snapshot));
    assert_eq!(target, [0xff0000, 0xff0000, 0x80, 0x80, 0xff0000, 0xff0000, 0x80, 0x80]);
    draw(&mut target, 4, 2, None);
    assert_eq!(target, [0; 8]);
}

#[test]
fn invalid_dimensions_and_truncated_bytes_are_rejected() {
    let bytes = Rc::new(RefCell::new(vec![0; 4]));
    assert!(Pixels::new(bytes.clone(), 0.0, 1.0).is_err());
    assert!(Pixels::new(bytes.clone(), 2.0, 1.0).is_err());
    let source = Pixels::new(bytes.clone(), 1.0, 1.0).unwrap();
    bytes.borrow_mut().pop();
    assert!(source.snapshot().is_err());
}
