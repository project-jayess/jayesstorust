use crate::jayess_scene_image_file::read;
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_image_webp::detects;
use crate::jayess_skia_webp_animation_read::read_frames;
use skia_safe::{codec::Options, Codec, Image};
use std::{any::Any, rc::Rc};

pub(crate) type AnimationHandle = Rc<Animation>;

pub(crate) fn load_animation(source: Rc<str>) -> Rc<dyn Any> {
    Rc::new(Animation::load(&source).unwrap_or_else(|error| failure("loadAnimation", &error)))
}

#[derive(Clone)]
pub(crate) struct Animation {
    frames: Vec<(u64, Image)>,
    duration: u64,
}

impl Animation {
    pub(crate) fn load(source: &str) -> Result<Self, String> {
        let error = || format!("cannot decode animated XML image '{source}'");
        let data = read(source)?;
        if detects(data.as_bytes()) {
            let decoded = read_frames(data.as_bytes(), "loadAnimation", false)
                .map_err(|detail| format!("{}: {detail}", error()))?;
            let mut duration = 0;
            let frames = decoded.frames.into_iter().map(|(image, millis)| {
                duration += u64::from(millis.max(1));
                (duration, image.borrow_mut().snapshot())
            }).collect();
            return Ok(Self { frames, duration });
        }
        let mut codec = Codec::from_data(data).ok_or_else(error)?;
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
