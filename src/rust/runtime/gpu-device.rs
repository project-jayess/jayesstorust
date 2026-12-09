use std::{cell::RefCell, rc::Rc};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Backend {
    Validation,
    Software,
    Direct3d12,
}

pub(crate) type DeviceHandle = Rc<Device>;

pub(crate) struct Device {
    pub(crate) backend: Backend,
    pub(crate) raw: wgpu::Device,
    pub(crate) queue: wgpu::Queue,
}

pub(crate) fn create((backend,): (Rc<str>,)) -> DeviceHandle {
    let device = match backend.as_ref() {
        "validation" => fallback(Backend::Validation),
        "software" => fallback(Backend::Software),
        "auto" => dx12().unwrap_or_else(|| fallback(Backend::Software)),
        "direct3d12" => {
            dx12().unwrap_or_else(|| fail("createDevice", "Direct3D 12 hardware is unavailable"))
        }
        _ => fail(
            "createDevice",
            "expected auto, validation, software, or direct3d12",
        ),
    };
    Rc::new(device)
}

fn fallback(backend: Backend) -> Device {
    let (raw, queue) = wgpu::Device::noop(&descriptor());
    Device {
        backend,
        raw,
        queue,
    }
}

fn dx12() -> Option<Device> {
    #[cfg(windows)]
    {
        if std::env::var_os("JAYESS_DISABLE_GPU").is_none_or(|value| value != "1") {
            return crate::jayess_gpu_dx12::open();
        }
    }
    None
}

pub(crate) fn descriptor() -> wgpu::DeviceDescriptor<'static> {
    wgpu::DeviceDescriptor {
        label: Some("Jayess GPU"),
        required_limits: wgpu::Limits {
            max_buffer_size: 64 * 1024 * 1024,
            max_texture_dimension_2d: 4096,
            max_vertex_buffers: 8,
            max_sampled_textures_per_shader_stage: 8,
            ..wgpu::Limits::downlevel_defaults()
        },
        ..Default::default()
    }
}

type Capabilities = (Rc<str>, bool, bool, f64, f64, f64, f64);

pub(crate) fn capabilities(device: DeviceHandle) -> Rc<RefCell<Capabilities>> {
    let backend = match device.backend {
        Backend::Validation => "validation",
        Backend::Software => "software",
        Backend::Direct3d12 => "direct3d12",
    };
    let limits = device.raw.limits();
    Rc::new(RefCell::new((
        Rc::from(backend),
        device.backend == Backend::Direct3d12,
        device.backend != Backend::Software,
        limits.max_buffer_size as f64,
        f64::from(limits.max_texture_dimension_2d),
        f64::from(limits.max_vertex_buffers),
        f64::from(limits.max_sampled_textures_per_shader_stage),
    )))
}

pub(crate) fn fail(operation: &str, error: impl std::fmt::Display) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("gpu.{operation}: {error}"),
    )))
}

pub(crate) fn integer(operation: &str, name: &str, value: f64, min: u64, max: u64) -> u64 {
    if !value.is_finite() || value.fract() != 0.0 || value < min as f64 || value > max as f64 {
        fail(
            operation,
            format!("{name} must be an integer from {min} through {max}"),
        );
    }
    value as u64
}

pub(crate) fn checked<T>(device: &Device, operation: &str, work: impl FnOnce() -> T) -> T {
    device.raw.push_error_scope(wgpu::ErrorFilter::Validation);
    let value = work();
    if let Some(error) = pollster::block_on(device.raw.pop_error_scope()) {
        fail(operation, error);
    }
    value
}
