use skia_safe::{AlphaType, ColorType, ImageInfo};
use std::{error::Error, io, num::NonZeroU32, rc::Rc};
use winit::window::Window;

pub struct FramePresenter {
    surface: softbuffer::Surface<Rc<Window>, Rc<Window>>,
    _context: softbuffer::Context<Rc<Window>>,
    pixels: Vec<u8>,
}

impl FramePresenter {
    pub fn new(window: Rc<Window>) -> Result<Self, Box<dyn Error>> {
        let context = softbuffer::Context::new(window.clone())?;
        let surface = softbuffer::Surface::new(&context, window)?;
        Ok(Self {
            surface,
            _context: context,
            pixels: Vec::new(),
        })
    }

    pub fn present(&mut self, width: NonZeroU32, height: NonZeroU32) -> Result<(), Box<dyn Error>> {
        let mut scene = jayess_skia_probe::scene(f64::from(width.get()), f64::from(height.get()))?;
        let pixels = ImageInfo::new(
            (width.get() as i32, height.get() as i32),
            ColorType::BGRA8888,
            AlphaType::Opaque,
            None,
        );
        let stride = pixels.min_row_bytes();
        self.pixels.resize(pixels.compute_byte_size(stride), 0);
        if !scene.read_pixels(&pixels, &mut self.pixels, stride, (0, 0)) {
            return Err(io::Error::other("Skia pixel readback failed").into());
        }

        self.surface.resize(width, height)?;
        let mut destination = self.surface.buffer_mut()?;
        for (pixel, source) in destination.iter_mut().zip(self.pixels.chunks_exact(4)) {
            *pixel = u32::from_le_bytes([source[0], source[1], source[2], 0]);
        }
        destination.present()?;
        Ok(())
    }
}
