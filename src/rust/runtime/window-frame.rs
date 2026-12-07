use skia_safe::{AlphaType, Color, ColorType, Image, ImageInfo, Paint, Rect, Surface};
use std::{error::Error, io, num::NonZeroU32, rc::Rc};
use winit::window::Window;

pub(crate) struct Presenter {
    surface: softbuffer::Surface<Rc<Window>, Rc<Window>>,
    _context: softbuffer::Context<Rc<Window>>,
    pixels: Vec<u8>,
}

impl Presenter {
    pub(crate) fn new(window: Rc<Window>) -> Result<Self, Box<dyn Error>> {
        let context = softbuffer::Context::new(window.clone())?;
        let surface = softbuffer::Surface::new(&context, window)?;
        Ok(Self {
            surface,
            _context: context,
            pixels: Vec::new(),
        })
    }

    pub(crate) fn render(
        &mut self,
        window: &Window,
        image: Option<&Image>,
    ) -> Result<bool, Box<dyn Error>> {
        let size = window.inner_size();
        let (Some(width), Some(height)) =
            (NonZeroU32::new(size.width), NonZeroU32::new(size.height))
        else {
            return Ok(false);
        };
        let dimensions = (i32::try_from(size.width)?, i32::try_from(size.height)?);
        let mut raster = Surface::new_raster_n32_premul(dimensions)
            .ok_or_else(|| io::Error::other("Skia could not create a window-sized raster"))?;
        let canvas = raster.canvas();
        canvas.clear(Color::BLACK);
        if let Some(image) = image {
            let bounds = Rect::from_wh(size.width as f32, size.height as f32);
            canvas.draw_image_rect(image, None, bounds, &Paint::default());
        }

        let info = ImageInfo::new(dimensions, ColorType::BGRA8888, AlphaType::Opaque, None);
        let stride = info.min_row_bytes();
        self.pixels.resize(info.compute_byte_size(stride), 0);
        if !raster.read_pixels(&info, &mut self.pixels, stride, (0, 0)) {
            return Err(io::Error::other("Skia window pixel readback failed").into());
        }
        self.surface.resize(width, height)?;
        let mut pixels = self.surface.buffer_mut()?;
        for (destination, BGRA) in pixels.iter_mut().zip(self.pixels.chunks_exact(4)) {
            *destination = u32::from_le_bytes([BGRA[0], BGRA[1], BGRA[2], 0]);
        }
        window.pre_present_notify();
        pixels.present()?;
        Ok(image.is_some())
    }
}
