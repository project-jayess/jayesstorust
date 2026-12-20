use jayess_wry::{
    dpi::{PhysicalPosition, PhysicalSize},
    Rect, WebView,
};

pub(crate) type Pixels = (i32, i32, u32, u32);

pub(crate) struct Mounted {
    pub(crate) webview: WebView,
    pub(crate) pixels: Option<Pixels>,
    pub(crate) requested: Option<Pixels>,
}

impl Mounted {
    pub(crate) fn place(&mut self, target: Option<Pixels>) -> jayess_wry::Result<()> {
        if self.pixels == target {
            return Ok(());
        }
        match target {
            Some(bounds) => {
                self.webview.set_bounds(rect(bounds))?;
                if self.pixels.is_none() {
                    self.webview.set_visible(true)?;
                }
            }
            None => self.webview.set_visible(false)?,
        }
        self.pixels = target;
        Ok(())
    }
}

fn rect((x, y, width, height): Pixels) -> Rect {
    Rect {
        position: PhysicalPosition::new(x, y).into(),
        size: PhysicalSize::new(width, height).into(),
    }
}
