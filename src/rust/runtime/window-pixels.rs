use std::{cell::RefCell, io, rc::Rc};

pub(crate) type Bytes = Rc<RefCell<Vec<u8>>>;

pub(crate) struct Pixels {
    width: usize,
    height: usize,
    bytes: Bytes,
}

pub(crate) struct Picture {
    width: usize,
    height: usize,
    rgb: Vec<u32>,
}

impl Pixels {
    pub(crate) fn new(bytes: Bytes, width: f64, height: f64) -> io::Result<Self> {
        for dimension in [width, height] {
            if !(1.0..=f64::from(u32::MAX)).contains(&dimension) || dimension.fract() != 0.0 {
                return Err(io::Error::other(
                    "Frame dimensions must be positive integers",
                ));
            }
        }
        let source = Self {
            width: width as usize,
            height: height as usize,
            bytes,
        };
        source.validate(source.bytes.borrow().len())?;
        Ok(source)
    }

    fn validate(&self, length: usize) -> io::Result<()> {
        let expected = self
            .width
            .checked_mul(self.height)
            .and_then(|pixels| pixels.checked_mul(4));
        if expected != Some(length) {
            return Err(io::Error::other(
                "Frame bytes must contain four RGBA channels per pixel",
            ));
        }
        Ok(())
    }

    pub(crate) fn snapshot(&self) -> io::Result<Rc<Picture>> {
        let bytes = self.bytes.borrow();
        self.validate(bytes.len())?;
        let rgb = bytes
            .chunks_exact(4)
            .map(|pixel| {
                let alpha = u32::from(pixel[3]);
                let channel = |value| (u32::from(value) * alpha + 127) / 255;
                (channel(pixel[0]) << 16) | (channel(pixel[1]) << 8) | channel(pixel[2])
            })
            .collect();
        Ok(Rc::new(Picture {
            width: self.width,
            height: self.height,
            rgb,
        }))
    }
}

pub(crate) fn draw(target: &mut [u32], width: usize, height: usize, picture: Option<&Picture>) {
    let Some(picture) = picture else {
        target.fill(0);
        return;
    };
    if (picture.width, picture.height) == (width, height) {
        target.copy_from_slice(&picture.rgb);
        return;
    }
    for (y, row) in target.chunks_exact_mut(width).enumerate() {
        let source = (y as u64 * picture.height as u64 / height as u64) as usize * picture.width;
        for (x, pixel) in row.iter_mut().enumerate() {
            let column = (x as u64 * picture.width as u64 / width as u64) as usize;
            *pixel = picture.rgb[source + column];
        }
    }
}
