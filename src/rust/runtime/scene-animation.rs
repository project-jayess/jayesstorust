use crate::jayess_scene_image_file::read;
use skia_safe::{codec::Options, Codec, Image};
use std::{any::Any, rc::Rc};

pub(crate) type AnimationHandle = Rc<Animation>;

pub(crate) fn load_animation(source: Rc<str>) -> Rc<dyn Any> {
    Rc::new(Animation::load(&source).unwrap_or_else(|error| panic!("Jayess image: {error}")))
}

#[derive(Clone)]
pub(crate) struct Animation {
    frames: Vec<(u64, Image)>,
    duration: u64,
}

impl Animation {
    pub(crate) fn load(source: &str) -> Result<Self, String> {
        let error = || format!("cannot decode animated XML image '{source}'");
        let mut codec = Codec::from_data(read(source)?).ok_or_else(error)?;
        let mut duration = 0_u64;
        let mut frames = Vec::new();
        for index in 0..codec.get_frame_count().max(1) {
            let ms = codec
                .get_frame_info(index)
                .map_or(1, |frame| frame.duration.max(1));
            duration = duration.checked_add(ms as u64).ok_or_else(error)?;
            let options = Options {
                frame_index: index,
                ..Options::default()
            };
            let image = codec.get_image(None, &options).map_err(|_| error())?;
            frames.push((duration, image));
        }
        Ok(Self { frames, duration })
    }

    pub(crate) fn timing(&self) -> (u64, usize, impl Fn(usize) -> u64 + '_) {
        (self.duration, self.frames.len(), |index| {
            self.frames[index].0
        })
    }

    pub(crate) fn image_at(&self, time: u64) -> Image {
        let index = self.frames.partition_point(|(end, _)| *end <= time);
        self.frames[index].1.clone()
    }
}
