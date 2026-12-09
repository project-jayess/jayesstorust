use crate::jayess_gpu_buffer::BufferHandle;
use crate::jayess_gpu_device::{checked, fail, integer};
use crate::jayess_gpu_frame::FrameHandle;
use crate::jayess_gpu_pipeline::PipelineHandle;
use crate::jayess_gpu_texture::TextureHandle;
use std::{collections::BTreeMap, rc::Rc};

type Bindings<T> = Vec<(Option<f64>, T)>;
type Options = (f64, f64, Bindings<BufferHandle>, Bindings<TextureHandle>);

pub(crate) fn draw(frame: FrameHandle, pipeline: PipelineHandle, options: Options) {
    let (vertices, instances, buffers, textures) = options;
    if !Rc::ptr_eq(&frame.device, &pipeline.device) {
        fail("draw", "pipeline belongs to another device");
    }
    let vertices = integer("draw", "vertexCount", vertices, 1, u64::from(u32::MAX));
    let instances = integer("draw", "instanceCount", instances, 1, u64::from(u32::MAX));
    let buffers = slots(buffers, pipeline.vertices.len() as u32, "vertex buffer");
    if buffers.len() != pipeline.vertices.len() {
        fail("draw", "each pipeline vertex layout needs a buffer");
    }
    for (&slot, buffer) in &buffers {
        if !Rc::ptr_eq(&frame.device, &buffer.device)
            || !buffer.usage.contains(wgpu::BufferUsages::VERTEX)
        {
            fail(
                "draw",
                "vertex bindings require a vertex buffer from this device",
            );
        }
        let layout = &pipeline.vertices[slot as usize];
        if (vertices - 1) * layout.stride + layout.end > buffer.size {
            fail("draw", "vertex count exceeds buffer capacity");
        }
    }
    let textures = slots(
        textures,
        frame
            .device
            .raw
            .limits()
            .max_sampled_textures_per_shader_stage,
        "texture",
    );
    let bind_group = match &pipeline.textures {
        None if textures.is_empty() => None,
        Some((layout, required)) if textures.keys().eq(required.keys()) => {
            let entries = textures
                .iter()
                .map(|(&binding, texture)| {
                    if !Rc::ptr_eq(&frame.device, &texture.device) || !texture.uploaded.get() {
                        fail(
                            "draw",
                            "texture bindings require uploaded pixels from this device",
                        );
                    }
                    wgpu::BindGroupEntry {
                        binding,
                        resource: wgpu::BindingResource::TextureView(&texture.view),
                    }
                })
                .collect::<Vec<_>>();
            Some(checked(&frame.device, "draw", || {
                frame
                    .device
                    .raw
                    .create_bind_group(&wgpu::BindGroupDescriptor {
                        label: Some("Jayess bound textures"),
                        layout,
                        entries: &entries,
                    })
            }))
        }
        _ => fail("draw", "texture slots must match pipeline bindings"),
    };
    frame.draw(|work| {
        let mut pass = work.pass(wgpu::LoadOp::Load);
        pass.set_pipeline(&pipeline.raw);
        for (slot, buffer) in buffers {
            pass.set_vertex_buffer(slot, buffer.raw.slice(..));
        }
        if let Some(group) = bind_group.as_ref() {
            pass.set_bind_group(0, group, &[]);
        }
        pass.draw(0..vertices as u32, 0..instances as u32);
    });
}

fn slots<T>(bindings: Bindings<T>, limit: u32, kind: &str) -> BTreeMap<u32, T> {
    if bindings.len() > limit as usize {
        fail("draw", format!("too many {kind} bindings"));
    }
    let mut resolved = BTreeMap::new();
    for (index, (slot, entry)) in bindings.into_iter().enumerate() {
        let slot = integer(
            "draw",
            kind,
            slot.unwrap_or(index as f64),
            0,
            u64::from(limit - 1),
        ) as u32;
        if resolved.insert(slot, entry).is_some() {
            fail("draw", format!("duplicate {kind} slot"));
        }
    }
    resolved
}
