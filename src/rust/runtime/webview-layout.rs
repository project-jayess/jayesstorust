use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::AttachedScene;
use jayess_wry::{
    dpi::{PhysicalPosition, PhysicalSize},
    Rect, WebView,
};

pub(crate) type Pixels = (i32, i32, u32, u32);

pub(crate) struct Mounted {
    pub(crate) webview: WebView,
    pub(crate) pixels: Option<Pixels>,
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

pub(crate) fn placement(
    scene: &RasterSurface,
    id: &str,
    [width, height]: [u32; 2],
) -> Option<Pixels> {
    let (attached, sx, sy) = {
        let raster = scene.borrow();
        (
            raster.attachment::<AttachedScene>()?,
            width as f64 / raster.width() as f64,
            height as f64 / raster.height() as f64,
        )
    };
    let (slot, _) = attached.model.slot(id)?;
    let mut bounds = attached.model.views().group(slot)?.viewport.bounds;
    let place = attached.positions(scene)[slot];
    bounds.offset((place.shift[0], place.shift[1]));
    let x = (f64::from(bounds.left.max(place.clip.left)) * sx).round() as i32;
    let y = (f64::from(bounds.top.max(place.clip.top)) * sy).round() as i32;
    let right = (f64::from(bounds.right.min(place.clip.right)) * sx).round() as i32;
    let bottom = (f64::from(bounds.bottom.min(place.clip.bottom)) * sy).round() as i32;
    (x < right && y < bottom).then(|| (x, y, (right - x) as u32, (bottom - y) as u32))
}
