use crate::jayess_gpu_device::{checked, fail, integer, DeviceHandle};
use std::{cell::RefCell, rc::Rc};

pub(crate) type BufferHandle = Rc<Buffer>;
type Bytes = Rc<RefCell<Vec<u8>>>;

pub(crate) struct Buffer {
    pub(crate) device: DeviceHandle,
    pub(crate) raw: wgpu::Buffer,
    pub(crate) usage: wgpu::BufferUsages,
    pub(crate) size: u64,
    bytes: RefCell<Vec<u8>>,
}

pub(crate) fn create(device: DeviceHandle, (size, usage): (f64, Rc<str>)) -> BufferHandle {
    let size = integer(
        "createBuffer",
        "size",
        size,
        1,
        device.raw.limits().max_buffer_size,
    );
    let usage = match usage.as_ref() {
        "vertex" => wgpu::BufferUsages::VERTEX,
        "index" => wgpu::BufferUsages::INDEX,
        "uniform" => wgpu::BufferUsages::UNIFORM,
        "storage" => wgpu::BufferUsages::STORAGE,
        _ => fail(
            "createBuffer",
            "expected vertex, index, uniform, or storage usage",
        ),
    };
    let raw = checked(&device, "createBuffer", || {
        device.raw.create_buffer(&wgpu::BufferDescriptor {
            label: Some("Jayess buffer"),
            size: size.next_multiple_of(wgpu::COPY_BUFFER_ALIGNMENT),
            usage: usage | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        })
    });
    Rc::new(Buffer {
        device,
        raw,
        usage,
        size,
        bytes: RefCell::new(Vec::new()),
    })
}

pub(crate) fn upload(buffer: BufferHandle, data: Bytes) {
    let data = data.borrow();
    if data.len() as u64 > buffer.size {
        fail("uploadBuffer", "uploaded bytes exceed buffer capacity");
    }
    let mut bytes = vec![0; buffer.raw.size() as usize];
    bytes[..data.len()].copy_from_slice(&data);
    checked(&buffer.device, "uploadBuffer", || {
        buffer.device.queue.write_buffer(&buffer.raw, 0, &bytes)
    });
    bytes.truncate(buffer.size as usize);
    *buffer.bytes.borrow_mut() = bytes;
}

pub(crate) fn bytes(buffer: BufferHandle) -> Bytes {
    let mut bytes = buffer.bytes.borrow().clone();
    bytes.resize(buffer.size as usize, 0);
    Rc::new(RefCell::new(bytes))
}
