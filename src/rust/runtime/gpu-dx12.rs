#![cfg(windows)]

use crate::jayess_gpu_device::{descriptor, Backend, Device};

pub(crate) fn open() -> Option<Device> {
    let instance = wgpu::Instance::new(&wgpu::InstanceDescriptor {
        backends: wgpu::Backends::DX12,
        ..Default::default()
    });
    let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
        power_preference: wgpu::PowerPreference::HighPerformance,
        ..Default::default()
    }))
    .ok()?;
    if adapter.get_info().device_type == wgpu::DeviceType::Cpu {
        return None;
    }
    let (raw, queue) = pollster::block_on(adapter.request_device(&descriptor())).ok()?;
    Some(Device {
        backend: Backend::Direct3d12,
        raw,
        queue,
    })
}
