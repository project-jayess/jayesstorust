use crate::jayess_gpu_device::fail;
use crate::jayess_gpu_surface::{HostSurface, Surface, SurfaceHandle};
use crate::jayess_window::{present, WindowHandle};

pub(crate) fn create(window: WindowHandle) -> SurfaceHandle {
    if window.borrow().closing {
        fail("createSurface", "window is closed");
    }
    let view = window.clone();
    Surface::window(HostSurface {
        size: Box::new(move || {
            let state = view.borrow();
            if state.closing {
                return None;
            }
            let size = state.view.as_ref()?.window.inner_size();
            Some((size.width, size.height))
        }),
        present: Box::new(move |image| {
            if window.borrow().closing {
                return false;
            }
            present(window.clone(), image);
            true
        }),
    })
}
