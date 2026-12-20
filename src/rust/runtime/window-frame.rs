use crate::jayess_window_pixels::{self as pixels, Picture};
use std::{error::Error, num::NonZeroU32, rc::Rc, sync::Arc};
use winit::window::Window;

struct Frame {
    size: (u32, u32),
    picture: Option<Rc<Picture>>,
}

impl Frame {
    fn matches(&self, size: (u32, u32), picture: Option<&Rc<Picture>>) -> bool {
        self.size == size
            && match (self.picture.as_ref(), picture) {
                (Some(old), Some(current)) => Rc::ptr_eq(old, current),
                (None, None) => true,
                _ => false,
            }
    }
}

pub(crate) struct Presenter {
    surface: softbuffer::Surface<Arc<Window>, Arc<Window>>,
    _context: softbuffer::Context<Arc<Window>>,
    previous: Option<Frame>,
}

impl Presenter {
    pub(crate) fn new(window: Arc<Window>) -> Result<Self, Box<dyn Error>> {
        let context = softbuffer::Context::new(window.clone())?;
        let surface = softbuffer::Surface::new(&context, window)?;
        Ok(Self {
            surface,
            _context: context,
            previous: None,
        })
    }

    pub(crate) fn render(
        &mut self,
        window: &Window,
        picture: Option<&Rc<Picture>>,
    ) -> Result<bool, Box<dyn Error>> {
        let size = window.inner_size();
        let (Some(width), Some(height)) =
            (NonZeroU32::new(size.width), NonZeroU32::new(size.height))
        else {
            return Ok(false);
        };
        let size = (size.width, size.height);
        self.surface.resize(width, height)?;
        let mut buffer = self.surface.buffer_mut()?;
        let previous = self.previous.take();
        if buffer.age() != 1 || !previous.is_some_and(|old| old.matches(size, picture)) {
            pixels::draw(
                &mut buffer,
                size.0 as usize,
                size.1 as usize,
                picture.map(Rc::as_ref),
            );
        }
        window.pre_present_notify();
        buffer.present()?;
        self.previous = Some(Frame {
            size,
            picture: picture.cloned(),
        });
        Ok(picture.is_some())
    }
}
