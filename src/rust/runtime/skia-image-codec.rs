use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_image_data::{pixel_count, read_file, Bytes, Metadata};
use crate::jayess_skia_image_netpbm as netpbm;
use crate::jayess_skia_image_tga as tga;
use crate::jayess_skia_image_webp as webp;
use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use skia_safe::{Codec, Data, EncodedImageFormat};
use std::{cell::RefCell, rc::Rc};

fn codec(data: Data, expected: Option<EncodedImageFormat>, operation: &str) -> Codec<'static> {
    let codec = Codec::from_data(data).unwrap_or_else(|| failure(operation, "unrecognized image data"));
    if expected.is_some_and(|format| codec.encoded_format() != format) {
        failure(operation, "image data does not match the requested format");
    }
    codec
}

fn decode_data(data: Data, expected: Option<EncodedImageFormat>, operation: &str) -> RasterSurface {
    if expected.is_none() {
        if webp::detects(data.as_bytes()) { return webp::decode(data.as_bytes(), operation); }
        if let Some(format) = netpbm::detect(data.as_bytes()) {
            return netpbm::decode(data.as_bytes(), format, operation);
        }
    }
    let mut codec = codec(data, expected, operation);
    let dimensions = codec.dimensions();
    pixel_count(dimensions.width, dimensions.height, operation);
    let decoded = codec.get_image(None, None)
        .unwrap_or_else(|error| failure(operation, &format!("image decoding failed: {error:?}")));
    let raster = create_canvas(decoded.width().into(), decoded.height().into());
    raster.borrow_mut().canvas().draw_image(&decoded, (0.0, 0.0), None);
    raster
}

macro_rules! codec_operations {
    ($decode:ident, $load:ident, $format:expr, $decode_name:literal, $load_name:literal) => {
        pub(crate) fn $decode(bytes: Bytes) -> RasterSurface {
            decode_data(Data::new_copy(&bytes.borrow()), $format, $decode_name)
        }
        pub(crate) fn $load(path: Rc<str>) -> RasterSurface {
            decode_data(read_file(&path, $load_name), $format, $load_name)
        }
    };
}

pub(crate) fn decode_image(bytes: Bytes) -> RasterSurface {
    decode_data(Data::new_copy(&bytes.borrow()), None, "decodeImage")
}

fn is_tga(path: &str) -> bool {
    std::path::Path::new(path).extension().and_then(std::ffi::OsStr::to_str)
        .is_some_and(|extension| extension.eq_ignore_ascii_case("tga"))
}

fn decode_file_data(data: Data, tga_file: bool, operation: &str) -> RasterSurface {
    if tga_file { return tga::decode(data.as_bytes(), operation); }
    decode_data(data, None, operation)
}

pub(crate) fn load_image(path: Rc<str>) -> RasterSurface {
    let operation = "loadImage";
    decode_file_data(read_file(&path, operation), is_tga(&path), operation)
}

pub(crate) fn pack_image((format, bytes): (&str, &'static [u8])) -> RasterSurface {
    decode_file_data(Data::new_with_owner(bytes), format == "tga", "packImage")
}
codec_operations!(decode_png, load_png, Some(EncodedImageFormat::PNG), "decodePng", "loadPng");
codec_operations!(decode_jpeg, load_jpeg, Some(EncodedImageFormat::JPEG), "decodeJpeg", "loadJpeg");
codec_operations!(decode_gif, load_gif, Some(EncodedImageFormat::GIF), "decodeGif", "loadGif");
codec_operations!(decode_bmp, load_bmp, Some(EncodedImageFormat::BMP), "decodeBmp", "loadBmp");

pub(crate) fn metadata_from_file(path: Rc<str>) -> Metadata {
    let operation = "metadataFromFile";
    let data = read_file(&path, operation);
    if is_tga(&path) { return tga::metadata(data.as_bytes(), operation); }
    if webp::detects(data.as_bytes()) { return webp::metadata(data.as_bytes(), operation); }
    if let Some(format) = netpbm::detect(data.as_bytes()) {
        return netpbm::metadata(data.as_bytes(), format, operation);
    }
    let codec = codec(data, None, operation);
    let size = codec.dimensions();
    let format = format!("{:?}", codec.encoded_format()).to_ascii_lowercase();
    Rc::new(RefCell::new((size.width.into(), size.height.into(), Rc::from(format))))
}

pub(crate) fn encode_png(image: RasterSurface) -> Bytes {
    let png = super::jayess_skia_raster::png_data(image)
        .unwrap_or_else(|| failure("encodePng", "Skia could not encode PNG"));
    Rc::new(RefCell::new(png.as_bytes().to_vec()))
}
