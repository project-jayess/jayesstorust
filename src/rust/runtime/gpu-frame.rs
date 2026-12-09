use crate::jayess_gpu_device::{checked, fail, Backend, DeviceHandle};
use crate::jayess_gpu_readback::submit;
use crate::jayess_gpu_surface::SurfaceHandle;
use crate::jayess_skia_raster::{color, create_canvas, RasterSurface};
use std::{cell::RefCell, rc::Rc};

pub(crate) const FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;
pub(crate) type FrameHandle = Rc<Frame>;
type Channels = (f64, f64, f64, f64);

pub(crate) struct Frame {
    pub(crate) device: DeviceHandle,
    target: SurfaceHandle,
    work: RefCell<Option<Work>>,
}

enum Work {
    Graphics(Graphics),
    Software(RasterSurface),
}

pub(crate) struct Graphics {
    pub(crate) texture: wgpu::Texture,
    pub(crate) encoder: wgpu::CommandEncoder,
    view: wgpu::TextureView,
}

impl Graphics {
    pub(crate) fn pass(&mut self, load: wgpu::LoadOp<wgpu::Color>) -> wgpu::RenderPass<'_> {
        self.encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("Jayess frame"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &self.view,
                depth_slice: None,
                resolve_target: None,
                ops: wgpu::Operations {
                    load,
                    store: wgpu::StoreOp::Store,
                },
            })],
            ..Default::default()
        })
    }
}

impl Frame {
    pub(crate) fn draw(&self, render: impl FnOnce(&mut Graphics)) {
        let mut state = self.work.borrow_mut();
        match state
            .as_mut()
            .unwrap_or_else(|| fail("draw", "frame has ended"))
        {
            Work::Graphics(graphics) => checked(&self.device, "draw", || render(graphics)),
            Work::Software(_) => fail(
                "draw",
                "the software device supports clear and presentation",
            ),
        }
    }
}

impl Drop for Frame {
    fn drop(&mut self) {
        if self.work.get_mut().is_some() {
            self.target.open.set(false);
        }
    }
}

pub(crate) fn begin(device: DeviceHandle, target: SurfaceHandle) -> FrameHandle {
    if target.open.get() {
        fail("beginFrame", "surface already has an open frame");
    }
    if device.backend == Backend::Validation && target.window_backed() {
        fail("beginFrame", "validation requires an offscreen surface");
    }
    let (width, height) = target
        .size()
        .unwrap_or_else(|| fail("beginFrame", "surface is closed"));
    let max = device.raw.limits().max_texture_dimension_2d;
    if width == 0 || height == 0 || width > max || height > max {
        fail("beginFrame", "surface dimensions exceed the device limits");
    }
    let work = if device.backend == Backend::Software {
        Work::Software(create_canvas(f64::from(width), f64::from(height)))
    } else {
        let texture = checked(&device, "beginFrame", || {
            device.raw.create_texture(&wgpu::TextureDescriptor {
                label: Some("Jayess render target"),
                size: wgpu::Extent3d {
                    width,
                    height,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format: FORMAT,
                usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
                view_formats: &[],
            })
        });
        let view = texture.create_view(&Default::default());
        let encoder = device.raw.create_command_encoder(&Default::default());
        Work::Graphics(Graphics {
            texture,
            encoder,
            view,
        })
    };
    target.open.set(true);
    Rc::new(Frame {
        device,
        target,
        work: RefCell::new(Some(work)),
    })
}

pub(crate) fn clear(frame: FrameHandle, rgba: Channels) {
    let (red, green, blue, alpha) = rgba;
    if [red, green, blue]
        .into_iter()
        .any(|value| !(0.0..=255.0).contains(&value))
        || !(0.0..=1.0).contains(&alpha)
    {
        fail(
            "clear",
            "RGB components must be in 0 through 255 and alpha in 0 through 1",
        );
    }
    let mut work = frame.work.borrow_mut();
    match work
        .as_mut()
        .unwrap_or_else(|| fail("clear", "frame has ended"))
    {
        Work::Graphics(graphics) => {
            let value = wgpu::Color {
                r: red / 255.0,
                g: green / 255.0,
                b: blue / 255.0,
                a: alpha,
            };
            drop(graphics.pass(wgpu::LoadOp::Clear(value)));
        }
        Work::Software(image) => {
            image.borrow_mut().canvas().clear(color(rgba));
        }
    }
}

pub(crate) fn end(frame: FrameHandle) -> Option<RasterSurface> {
    let work = frame
        .work
        .borrow_mut()
        .take()
        .unwrap_or_else(|| fail("endFrame", "frame has ended"));
    frame.target.open.set(false);
    let image = match work {
        Work::Graphics(graphics) => submit(&frame.device, graphics, frame.target.window_backed()),
        Work::Software(image) => Some(image),
    };
    if let Some(image) = &image {
        frame.target.present(image.clone());
    }
    image
}
