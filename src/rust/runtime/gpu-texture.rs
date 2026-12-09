use crate::jayess_gpu_device::{checked, fail, integer, DeviceHandle};
use crate::jayess_skia_image_data::read_rgba;
use crate::jayess_skia_raster::RasterSurface;
use std::{cell::Cell, rc::Rc};

pub(crate) type TextureHandle = Rc<Texture>;

pub(crate) struct Texture {
    pub(crate) device: DeviceHandle,
    pub(crate) view: wgpu::TextureView,
    pub(crate) uploaded: Cell<bool>,
    raw: wgpu::Texture,
}

pub(crate) fn create(
    device: DeviceHandle,
    (width, height, format): (f64, f64, Rc<str>),
) -> TextureHandle {
    if format.as_ref() != "rgba8unorm" {
        fail("createTexture", "expected rgba8unorm format");
    }
    let max = u64::from(device.raw.limits().max_texture_dimension_2d);
    let width = integer("createTexture", "width", width, 1, max) as u32;
    let height = integer("createTexture", "height", height, 1, max) as u32;
    let raw = checked(&device, "createTexture", || {
        device.raw.create_texture(&wgpu::TextureDescriptor {
            label: Some("Jayess image texture"),
            size: wgpu::Extent3d {
                width,
                height,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::COPY_DST | wgpu::TextureUsages::TEXTURE_BINDING,
            view_formats: &[],
        })
    });
    let view = raw.create_view(&Default::default());
    Rc::new(Texture {
        device,
        view,
        uploaded: Cell::new(false),
        raw,
    })
}

pub(crate) fn upload(texture: TextureHandle, image: RasterSurface) {
    let size = texture.raw.size();
    {
        let image = image.borrow();
        if image.width() as u32 != size.width || image.height() as u32 != size.height {
            fail("uploadImage", "image and texture dimensions must match");
        }
    }
    let (_, _, rgba) = read_rgba(image, "gpu.uploadImage");
    checked(&texture.device, "uploadImage", || {
        texture.device.queue.write_texture(
            texture.raw.as_image_copy(),
            &rgba,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(size.width * 4),
                rows_per_image: None,
            },
            size,
        );
    });
    texture.uploaded.set(true);
}
