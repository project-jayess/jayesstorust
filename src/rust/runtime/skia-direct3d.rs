#![cfg(windows)]

use crate::jayess_skia_raster::{from_surface, RasterSurface, SurfaceDevice};
use jayess_windows_d3d::Win32::Graphics::{
    Direct3D::D3D_FEATURE_LEVEL_11_0,
    Direct3D12::{D3D12CreateDevice, ID3D12Device},
    Dxgi::{CreateDXGIFactory1, IDXGIAdapter1, IDXGIFactory1, DXGI_ADAPTER_FLAG_SOFTWARE},
};
use skia_safe::{gpu, AlphaType, ColorType, Image, ImageInfo, Surface};

struct Device {
    context: gpu::DirectContext,
    _backend: gpu::d3d::BackendContext,
}

impl Device {
    fn readback(&mut self, surface: &mut Surface) -> Option<Image> {
        surface
            .image_snapshot()
            .make_raster_image(&mut self.context, None)
    }
}

pub(crate) fn create_canvas(dimensions: (i32, i32)) -> Option<RasterSurface> {
    let factory: IDXGIFactory1 = unsafe { CreateDXGIFactory1() }.ok()?;
    (0..)
        .map_while(|index| unsafe { factory.EnumAdapters1(index) }.ok())
        .find_map(|adapter| create_surface(adapter, dimensions))
}

fn create_surface(adapter: IDXGIAdapter1, dimensions: (i32, i32)) -> Option<RasterSurface> {
    let mut device = open_device(adapter)?;
    let info = ImageInfo::new(dimensions, ColorType::RGBA8888, AlphaType::Premul, None);
    let surface = gpu::surfaces::render_target(
        &mut device.context,
        gpu::Budgeted::Yes,
        &info,
        None,
        gpu::SurfaceOrigin::TopLeft,
        None,
        None,
        None,
    )?;
    let backing = SurfaceDevice {
        name: "direct3d12",
        readback: Box::new(move |surface| device.readback(surface)),
    };
    Some(from_surface(surface, Some(backing), (0.0, 0.0, 0.0, 0.0)))
}

fn open_device(adapter: IDXGIAdapter1) -> Option<Device> {
    let description = unsafe { adapter.GetDesc1() }.ok()?;
    if description.Flags & DXGI_ADAPTER_FLAG_SOFTWARE.0 as u32 != 0 {
        return None;
    }
    let mut device: Option<ID3D12Device> = None;
    unsafe { D3D12CreateDevice(&adapter, D3D_FEATURE_LEVEL_11_0, &mut device) }.ok()?;
    let device = device?;
    let queue = unsafe { device.CreateCommandQueue(&Default::default()) }.ok()?;
    let backend = gpu::d3d::BackendContext {
        adapter,
        device,
        queue,
        memory_allocator: None,
        protected_context: gpu::Protected::No,
    };
    // The surface owns the context, which is dropped before these Direct3D handles.
    let context = unsafe { gpu::direct_contexts::make_d3d(&backend, None) }?;
    Some(Device {
        context,
        _backend: backend,
    })
}
