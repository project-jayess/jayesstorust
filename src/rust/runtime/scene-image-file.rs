use skia_safe::{images, Data, Image};
use std::{fs, path::Path};

pub(crate) fn load(source: &str) -> Result<Image, String> {
    images::deferred_from_encoded_data(read(source)?, None)
        .and_then(|image| image.make_raster_image(None, None))
        .ok_or_else(|| format!("cannot decode XML image '{source}'"))
}

pub(crate) fn read(source: &str) -> Result<Data, String> {
    if source.is_empty()
        || source.contains("://")
        || source.starts_with("//")
        || source.starts_with("\\\\")
    {
        return Err(format!(
            "XML image source '{source}' requires a local file path"
        ));
    }
    let path = Path::new(source);
    let problem = |error: std::io::Error| format!("cannot read XML image '{source}': {error}");
    if !fs::metadata(path).map_err(problem)?.is_file() {
        return Err(format!("XML image '{source}' is not a regular file"));
    }
    Ok(Data::new_copy(&fs::read(path).map_err(problem)?))
}
