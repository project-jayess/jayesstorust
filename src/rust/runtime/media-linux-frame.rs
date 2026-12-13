#![cfg(target_os = "linux")]

use crate::jayess_media_frame::bgra_frame;
use crate::jayess_skia_raster::RasterSurface;
use gst::prelude::*;
use gst_app::AppSink;
use gst_video::{VideoFrameExt, VideoFrameRef, VideoInfo};

pub(crate) fn sink() -> Result<AppSink, String> {
    let caps = gst::Caps::builder("video/x-raw").field("format", "BGRA").build();
    gst::ElementFactory::make("appsink")
        .property("caps", &caps)
        .property("sync", true)
        .property("max-buffers", 2_u32)
        .property("drop", true)
        .property("wait-on-eos", false)
        .build()
        .map_err(|error| error.to_string())?
        .downcast::<AppSink>()
        .map_err(|_| "GStreamer appsink has the wrong type".into())
}

pub(crate) fn next(sink: &AppSink, playing: bool) -> Result<Option<RasterSurface>, String> {
    let sample = if playing {
        sink.try_pull_sample(gst::ClockTime::ZERO)
    } else {
        sink.try_pull_preroll(gst::ClockTime::ZERO)
    };
    let Some(sample) = sample else { return Ok(None); };
    let caps = sample.caps().ok_or("GStreamer frame has no video format")?;
    let buffer = sample.buffer().ok_or("GStreamer frame has no pixel buffer")?;
    let info = VideoInfo::from_caps(caps).map_err(|error| error.to_string())?;
    let pixels = VideoFrameRef::from_buffer_ref_readable(buffer, &info).map_err(|error| error.to_string())?;
    let stride = usize::try_from(pixels.plane_stride()[0]).map_err(|_| "Invalid GStreamer video row stride")?;
    let bytes = pixels.plane_data(0).map_err(|error| error.to_string())?;
    bgra_frame(pixels.width(), pixels.height(), stride, bytes).map(Some).map_err(str::to_owned)
}
