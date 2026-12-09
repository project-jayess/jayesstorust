use crate::jayess_gpu_device::{fail, integer};
use std::{collections::BTreeSet, rc::Rc};

type Attribute = (f64, f64, Rc<str>);
pub(crate) type Layouts = Vec<(f64, Vec<Attribute>)>;

pub(crate) struct VertexLayout {
    pub(crate) stride: u64,
    pub(crate) end: u64,
    pub(crate) attributes: Vec<wgpu::VertexAttribute>,
}

pub(crate) fn parse(options: Layouts, limits: &wgpu::Limits) -> Vec<VertexLayout> {
    if options.len() > limits.max_vertex_buffers as usize {
        fail("createPipeline", "too many vertex layouts for this device");
    }
    let mut used = BTreeSet::new();
    options
        .into_iter()
        .map(|(stride, attributes)| {
            let stride = integer(
                "createPipeline",
                "stride",
                stride,
                1,
                u64::from(limits.max_vertex_buffer_array_stride),
            );
            if stride % wgpu::VERTEX_STRIDE_ALIGNMENT != 0 || attributes.is_empty() {
                fail(
                    "createPipeline",
                    "each layout needs vertex attributes and a stride aligned to four bytes",
                );
            }
            let mut end = 0;
            let attributes = attributes
                .into_iter()
                .map(|(location, offset, kind)| {
                    let format = match kind.as_ref() {
                        "float32" => wgpu::VertexFormat::Float32,
                        "float32x2" => wgpu::VertexFormat::Float32x2,
                        "float32x3" => wgpu::VertexFormat::Float32x3,
                        "float32x4" => wgpu::VertexFormat::Float32x4,
                        "unorm8x4" => wgpu::VertexFormat::Unorm8x4,
                        _ => fail("createPipeline", "unsupported vertex attribute format"),
                    };
                    let location = integer(
                        "createPipeline",
                        "location",
                        location,
                        0,
                        u64::from(limits.max_vertex_attributes - 1),
                    ) as u32;
                    let offset = integer("createPipeline", "offset", offset, 0, stride);
                    if offset + format.size() > stride || !used.insert(location) {
                        fail(
                            "createPipeline",
                            "attribute exceeds its stride or repeats a shader location",
                        );
                    }
                    end = end.max(offset + format.size());
                    wgpu::VertexAttribute {
                        format,
                        offset,
                        shader_location: location,
                    }
                })
                .collect();
            VertexLayout {
                stride,
                end,
                attributes,
            }
        })
        .collect()
}
