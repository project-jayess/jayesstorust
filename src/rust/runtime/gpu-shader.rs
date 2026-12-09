use crate::jayess_gpu_device::{checked, fail, Backend, DeviceHandle};
use naga::{ImageClass, ImageDimension, ScalarKind, ShaderStage, TypeInner};
use std::{borrow::Cow, collections::BTreeSet, rc::Rc};

pub(crate) type ShaderHandle = Rc<Shader>;
type Options = (Rc<str>, Rc<str>, Rc<str>);

pub(crate) struct Shader {
    pub(crate) device: DeviceHandle,
    pub(crate) raw: wgpu::ShaderModule,
    pub(crate) stage: ShaderStage,
    pub(crate) entry: Rc<str>,
    pub(crate) texture_slots: BTreeSet<u32>,
}

pub(crate) fn create(device: DeviceHandle, (stage, source, entry): Options) -> ShaderHandle {
    if device.backend == Backend::Software {
        fail(
            "createShader",
            "the software device supports clear and presentation",
        );
    }
    let stage = match stage.as_ref() {
        "vertex" => ShaderStage::Vertex,
        "fragment" => ShaderStage::Fragment,
        _ => fail("createShader", "expected vertex or fragment stage"),
    };
    let module = naga::front::wgsl::parse_str(&source)
        .unwrap_or_else(|error| fail("createShader", error.emit_to_string(&source)));
    let info = naga::valid::Validator::new(
        naga::valid::ValidationFlags::all(),
        naga::valid::Capabilities::empty(),
    )
    .validate(&module)
    .unwrap_or_else(|error| fail("createShader", error.emit_to_string(&source)));
    let index = module
        .entry_points
        .iter()
        .position(|point| point.name == *entry && point.stage == stage)
        .unwrap_or_else(|| {
            fail(
                "createShader",
                "the entry point does not match the selected stage",
            )
        });
    let reachable = info.get_entry_point(index);
    let mut texture_slots = BTreeSet::new();
    for (handle, variable) in module.global_variables.iter() {
        if reachable[handle].is_empty() {
            continue;
        }
        let Some(binding) = variable.binding.as_ref() else {
            continue;
        };
        let sampled = matches!(
            module.types[variable.ty].inner,
            TypeInner::Image {
                dim: ImageDimension::D2,
                arrayed: false,
                class: ImageClass::Sampled {
                    kind: ScalarKind::Float,
                    multi: false
                }
            }
        );
        if !sampled || binding.group != 0 {
            fail(
                "createShader",
                "draw shaders bind texture_2d<f32> values in group zero",
            );
        }
        if binding.binding >= device.raw.limits().max_sampled_textures_per_shader_stage {
            fail(
                "createShader",
                "texture binding exceeds the device slot limit",
            );
        }
        texture_slots.insert(binding.binding);
    }
    let raw = checked(&device, "createShader", || {
        device
            .raw
            .create_shader_module(wgpu::ShaderModuleDescriptor {
                label: Some("Jayess shader"),
                source: wgpu::ShaderSource::Wgsl(Cow::Borrowed(&source)),
            })
    });
    Rc::new(Shader {
        device,
        raw,
        stage,
        entry,
        texture_slots,
    })
}
