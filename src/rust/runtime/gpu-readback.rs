use crate::jayess_gpu_device::{checked, fail, Backend, Device};
use crate::jayess_gpu_frame::Graphics;
use crate::jayess_skia_image_data::rgba_raster;
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::AlphaType;

pub(crate) fn submit(device: &Device, mut work: Graphics, present: bool) -> Option<RasterSurface> {
    if !present || device.backend == Backend::Validation {
        checked(device, "endFrame", || {
            device.queue.submit([work.encoder.finish()])
        });
        return None;
    }
    let size = work.texture.size();
    let row = size.width * 4;
    let stride =
        row.div_ceil(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT) * wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
    let buffer = device.raw.create_buffer(&wgpu::BufferDescriptor {
        label: Some("Jayess presentation readback"),
        size: u64::from(stride) * u64::from(size.height),
        usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
        mapped_at_creation: false,
    });
    work.encoder.copy_texture_to_buffer(
        work.texture.as_image_copy(),
        wgpu::TexelCopyBufferInfo {
            buffer: &buffer,
            layout: wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(stride),
                rows_per_image: None,
            },
        },
        size,
    );
    let complete = checked(device, "endFrame", || {
        device.queue.submit([work.encoder.finish()])
    });
    let region = buffer.slice(..);
    let (tx, rx) = std::sync::mpsc::sync_channel(1);
    region.map_async(wgpu::MapMode::Read, move |result| {
        let _ = tx.send(result);
    });
    device
        .raw
        .poll(wgpu::PollType::wait_for(complete))
        .unwrap_or_else(|error| fail("endFrame", error));
    rx.recv()
        .unwrap_or_else(|error| fail("endFrame", error))
        .unwrap_or_else(|error| fail("endFrame", error));
    let mapped = region.get_mapped_range();
    let rgba = mapped
        .chunks_exact(stride as usize)
        .flat_map(|bytes| bytes[..row as usize].iter().copied())
        .collect();
    drop(mapped);
    buffer.unmap();
    Some(rgba_raster(
        size.width as i32,
        size.height as i32,
        rgba,
        AlphaType::Unpremul,
        "gpu.endFrame",
    ))
}
