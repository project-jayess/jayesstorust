use crate::jayess_bitmap_font::FontHandle;
use crate::jayess_vector_font::{from_typeface, pixel_size};
use skia_safe::{Data, FontMgr};
use std::rc::Rc;

pub(crate) fn decode(name: Rc<str>, bytes: &[u8], size: f64) -> Result<FontHandle, String> {
    let size = pixel_size(size)?;
    if name.is_empty() {
        return Err("expected a nonempty font name".into());
    }
    let typeface = FontMgr::new()
        .new_from_data(Data::new_copy(bytes), None)
        .ok_or("Skia could not decode the vector font")?;
    Ok(from_typeface(name, typeface, size))
}
