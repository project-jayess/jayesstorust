use crate::jayess_gpu_device::{checked, fail, DeviceHandle};
use crate::jayess_gpu_frame::FORMAT;
use crate::jayess_gpu_shader::ShaderHandle;
use crate::jayess_gpu_vertex_layout::{parse, Layouts, VertexLayout};
use naga::ShaderStage;
use std::{collections::BTreeMap, rc::Rc};

pub(crate) type PipelineHandle = Rc<Pipeline>;
type Options = (ShaderHandle, ShaderHandle, Rc<str>, Layouts);

pub(crate) struct Pipeline {
    pub(crate) device: DeviceHandle,
    pub(crate) raw: wgpu::RenderPipeline,
    pub(crate) vertices: Vec<VertexLayout>,
    pub(crate) textures: Option<(wgpu::BindGroupLayout, BTreeMap<u32, wgpu::ShaderStages>)>,
}

pub(crate) fn create(
    device: DeviceHandle,
    (vertex, fragment, primitive, layouts): Options,
) -> PipelineHandle {
    if !Rc::ptr_eq(&device, &vertex.device) || !Rc::ptr_eq(&device, &fragment.device) {
        fail(
            "createPipeline",
            "both shaders must belong to the pipeline device",
        );
    }
    if vertex.stage != ShaderStage::Vertex || fragment.stage != ShaderStage::Fragment {
        fail(
            "createPipeline",
            "expected vertex and fragment shaders in stage order",
        );
    }
    let topology = match primitive.as_ref() {
        "triangle-list" => wgpu::PrimitiveTopology::TriangleList,
        "line-list" => wgpu::PrimitiveTopology::LineList,
        _ => fail("createPipeline", "expected triangle-list or line-list"),
    };
    let vertices = parse(layouts, &device.raw.limits());
    let texture_slots: BTreeMap<_, _> = vertex
        .texture_slots
        .union(&fragment.texture_slots)
        .map(|slot| {
            let mut stage = wgpu::ShaderStages::empty();
            if vertex.texture_slots.contains(slot) {
                stage |= wgpu::ShaderStages::VERTEX;
            }
            if fragment.texture_slots.contains(slot) {
                stage |= wgpu::ShaderStages::FRAGMENT;
            }
            (*slot, stage)
        })
        .collect();
    let (raw, textures) = checked(&device, "createPipeline", || {
        let textures = make_textures(&device, &texture_slots);
        let groups = textures.iter().collect::<Vec<_>>();
        let layout = device
            .raw
            .create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
                label: Some("Jayess pipeline layout"),
                bind_group_layouts: &groups,
                push_constant_ranges: &[],
            });
        let buffers = vertices
            .iter()
            .map(|layout| wgpu::VertexBufferLayout {
                array_stride: layout.stride,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &layout.attributes,
            })
            .collect::<Vec<_>>();
        let raw = device
            .raw
            .create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some("Jayess render pipeline"),
                layout: Some(&layout),
                vertex: wgpu::VertexState {
                    module: &vertex.raw,
                    entry_point: Some(&vertex.entry),
                    buffers: &buffers,
                    compilation_options: Default::default(),
                },
                fragment: Some(wgpu::FragmentState {
                    module: &fragment.raw,
                    entry_point: Some(&fragment.entry),
                    compilation_options: Default::default(),
                    targets: &[Some(wgpu::ColorTargetState {
                        format: FORMAT,
                        blend: None,
                        write_mask: wgpu::ColorWrites::ALL,
                    })],
                }),
                primitive: wgpu::PrimitiveState {
                    topology,
                    ..Default::default()
                },
                multisample: Default::default(),
                depth_stencil: None,
                multiview: None,
                cache: None,
            });
        (raw, textures)
    });
    let textures = textures.map(|layout| (layout, texture_slots));
    Rc::new(Pipeline {
        device,
        raw,
        vertices,
        textures,
    })
}

fn make_textures(
    device: &DeviceHandle,
    slots: &BTreeMap<u32, wgpu::ShaderStages>,
) -> Option<wgpu::BindGroupLayout> {
    if slots.is_empty() {
        return None;
    }
    let entries = slots
        .iter()
        .map(|(&binding, &visibility)| wgpu::BindGroupLayoutEntry {
            binding,
            visibility,
            ty: wgpu::BindingType::Texture {
                sample_type: wgpu::TextureSampleType::Float { filterable: false },
                view_dimension: wgpu::TextureViewDimension::D2,
                multisampled: false,
            },
            count: None,
        })
        .collect::<Vec<_>>();
    Some(
        device
            .raw
            .create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
                label: Some("Jayess texture bindings"),
                entries: &entries,
            }),
    )
}
