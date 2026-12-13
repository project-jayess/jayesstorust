use crate::jayess_scene_animation::{Animation, AnimationHandle};
use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::{attrs, flag};
use crate::jayess_scene_image_file::load;
use crate::jayess_scene_playback::{Playback, PLAYBACK_ATTRIBUTES};
use crate::jayess_scene_shape::{Geometry, Shape};
use crate::jayess_scene_size::{box_size, Size, BOX_ATTRIBUTES};
use crate::jayess_scene_style::Style;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_xml_tree::Element;
use skia_safe::{Canvas, Color, Image, Paint, Rect};
use std::{any::Any, collections::BTreeMap, rc::Rc};

#[derive(Clone, Default)]
pub(crate) struct Images {
    handles: BTreeMap<String, ImageSource>,
    files: BTreeMap<String, SceneImage>,
    animations: BTreeMap<String, Animation>,
}

impl Images {
    pub(crate) fn replace_raster(&mut self, key: &str, surface: &RasterSurface) -> bool {
        let Some(ImageSource::Raster(image)) = self.handles.get_mut(key) else { return false; };
        *image = SceneImage::new(surface.borrow_mut().snapshot());
        true
    }

    pub(crate) fn has_animations(&self) -> bool {
        !self.animations.is_empty()
            || self
                .handles
                .values()
                .any(|source| matches!(source, ImageSource::Animation(_)))
    }
}
pub(crate) type ImageOptions<'a> = (Vec<(&'a str, ImageInput)>,);

pub(crate) enum ImageInput {
    Raster(RasterSurface),
    Animation(AnimationHandle),
}

impl ImageInput {
    pub(crate) fn animation(value: Rc<dyn Any>) -> Self {
        Self::Animation(value.downcast::<Animation>().expect("invalid Jayess animation handle"))
    }
}

#[derive(Clone)]
enum ImageSource {
    Raster(SceneImage),
    Animation(AnimationHandle),
}

#[derive(Clone)]
pub(crate) struct SceneImage {
    image: Image,
    contain: bool,
}

impl PartialEq for SceneImage {
    fn eq(&self, other: &Self) -> bool {
        self.image.unique_id() == other.image.unique_id() && self.contain == other.contain
    }
}

impl SceneImage {
    fn new(image: Image) -> Self { Self { image, contain: false } }

    pub(crate) fn draw(&self, canvas: &Canvas, bounds: Rect) {
        let bounds = if self.contain {
            let (width, height) = (self.image.width() as f32, self.image.height() as f32);
            let scale = (bounds.width() / width).min(bounds.height() / height);
            let (width, height) = (width * scale, height * scale);
            Rect::from_xywh(bounds.center_x() - width / 2.0, bounds.center_y() - height / 2.0, width, height)
        } else { bounds };
        canvas.draw_image_rect(&self.image, None, bounds, &Paint::default());
    }
}

pub(crate) fn snapshot(options: ImageOptions<'_>) -> Images {
    let handles = options
        .0
        .into_iter()
        .map(|(name, input)| {
            let source = match input {
                ImageInput::Raster(surface) => {
                    ImageSource::Raster(SceneImage::new(surface.borrow_mut().snapshot()))
                }
                ImageInput::Animation(animation) => ImageSource::Animation(animation),
            };
            (name.to_owned(), source)
        })
        .collect();
    Images {
        handles,
        ..Images::default()
    }
}

pub(crate) fn normalize(
    element: &Element,
    x: f32,
    y: f32,
    basis: Size,
    allocated: Option<Size>,
    images: &mut Rc<Images>,
    elapsed: u64,
) -> Result<Shape, String> {
    let mut allowed = vec![
        "x", "y", "xy", "id", "visible", "position", "src", "autoplay", "fit",
    ];
    allowed.extend_from_slice(BOX_ATTRIBUTES);
    allowed.extend_from_slice(FLEX_ATTRIBUTES);
    allowed.extend_from_slice(PLAYBACK_ATTRIBUTES);
    attrs(element, &allowed)?;
    let source = element
        .attributes
        .get("src")
        .or_else(|| element.attributes.get("id"))
        .ok_or("image requires a source key or id")?;
    let autoplay = flag(element, "autoplay", false)?;
    let playback = Playback::parse(element)?;
    let mut image = if let Some(image) = images.handles.get(source) {
        match image {
            ImageSource::Raster(image) => image.clone(),
            ImageSource::Animation(animation) => {
                frame(animation, if autoplay { elapsed } else { 0 }, &playback)
            }
        }
    } else if element.attributes.contains_key("src") {
        file_image(images, source, autoplay, elapsed, &playback)?
    } else {
        return Err(format!("unknown XML image source '{source}'"));
    };
    image.contain = match element.attributes.get("fit").map(String::as_str) {
        None | Some("stretch") => false,
        Some("contain") => true,
        Some(_) => return Err("image fit must be stretch or contain".into()),
    };
    let (w, h) = match allocated {
        Some(size) => size,
        None => box_size(element, basis, None)?,
    };
    let bounds = Rect::from_xywh(x, y, w, h);
    if !bounds.is_finite() {
        return Err("image bounds must be finite".into());
    }
    Ok(Shape {
        bounds,
        geometry: Geometry::Image(image),
        style: Style {
            fill: Color::TRANSPARENT,
            outline: Color::TRANSPARENT,
            thickness: 0.0,
            gradient: None,
        },
        shadow: None,
        label: None,
    })
}
fn file_image(
    images: &mut Rc<Images>,
    source: &str,
    autoplay: bool,
    elapsed: u64,
    playback: &Playback,
) -> Result<SceneImage, String> {
    if autoplay || playback.has_range() {
        if !images.animations.contains_key(source) {
            let animation = Animation::load(source)?;
            Rc::make_mut(images)
                .animations
                .insert(source.to_owned(), animation);
        }
        let time = if autoplay { elapsed } else { 0 };
        return Ok(frame(&images.animations[source], time, playback));
    }
    if let Some(image) = images.files.get(source) {
        return Ok(image.clone());
    }
    let image = SceneImage::new(load(source)?);
    Rc::make_mut(images)
        .files
        .insert(source.to_owned(), image.clone());
    Ok(image)
}

fn frame(animation: &Animation, elapsed: u64, playback: &Playback) -> SceneImage {
    let (duration, count, end) = animation.timing();
    SceneImage::new(animation.image_at(playback.source_time(elapsed, duration, count, end)))
}
