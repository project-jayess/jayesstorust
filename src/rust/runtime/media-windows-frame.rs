#![cfg(windows)]

use crate::jayess_media_frame::{bgra_frame, frame_size};
use crate::jayess_skia_raster::RasterSurface;
use jayess_windows::{
    core::{Interface, Result},
    Win32::{
        Foundation::{E_INVALIDARG, E_UNEXPECTED, RECT, S_FALSE},
        Graphics::Imaging::{CLSID_WICImagingFactory, GUID_WICPixelFormat32bppBGRA, IWICBitmap, IWICImagingFactory, WICBitmapCacheOnLoad},
        Media::MediaFoundation::{IMFMediaEngine, MFARGB, MF_MEDIA_ENGINE_READY_HAVE_CURRENT_DATA},
        System::Com::{CoCreateInstance, CLSCTX_INPROC_SERVER},
    },
};

struct Bitmap {
    handle: IWICBitmap,
    width: u32,
    height: u32,
    bgra: Vec<u8>,
}

pub(crate) struct Frames {
    factory: IWICImagingFactory,
    bitmap: Option<Bitmap>,
}

impl Frames {
    pub(crate) fn new() -> Result<Self> {
        let factory = unsafe { CoCreateInstance(&CLSID_WICImagingFactory, None, CLSCTX_INPROC_SERVER) }?;
        Ok(Self { factory, bitmap: None })
    }

    pub(crate) fn next(&mut self, engine: &IMFMediaEngine, force: bool) -> Result<Option<RasterSurface>> {
        if unsafe { !engine.HasVideo().as_bool() || engine.GetReadyState() < MF_MEDIA_ENGINE_READY_HAVE_CURRENT_DATA.0 as u16 } {
            return Ok(None);
        }
        let mut pts = 0;
        // Keep the HRESULT so S_FALSE stays distinct from a new frame.
        let result = unsafe { (engine.vtable().OnVideoStreamTick)(engine.as_raw(), &mut pts) };
        result.ok()?;
        if result == S_FALSE && !force { return Ok(None); }
        let (mut width, mut height) = (0, 0);
        unsafe { engine.GetNativeVideoSize(Some(&mut width), Some(&mut height))?; }
        let bitmap = self.bitmap(width, height)?;
        bitmap.copy_frame(engine).map(Some)
    }

    fn bitmap(&mut self, width: u32, height: u32) -> Result<&mut Bitmap> {
        if !self.bitmap.as_ref().is_some_and(|bitmap| (bitmap.width, bitmap.height) == (width, height)) {
            let bytes = frame_size(width, height).map_err(|_| E_INVALIDARG)?;
            let handle = unsafe { self.factory.CreateBitmap(width, height, &GUID_WICPixelFormat32bppBGRA, WICBitmapCacheOnLoad) }?;
            self.bitmap = Some(Bitmap { handle, width, height, bgra: vec![0; bytes] });
        }
        Ok(self.bitmap.as_mut().expect("video bitmap initialized"))
    }
}

impl Bitmap {
    fn copy_frame(&mut self, engine: &IMFMediaEngine) -> Result<RasterSurface> {
        let (w, h) = (self.width as i32, self.height as i32);
        let bounds = RECT { left: 0, top: 0, right: w, bottom: h };
        let border = MFARGB { rgbBlue: 0, rgbGreen: 0, rgbRed: 0, rgbAlpha: 255 };
        let stride = self.width * 4;
        unsafe {
            engine.TransferVideoFrame(&self.handle, None, &bounds, Some(&border))?;
            self.handle.CopyPixels(std::ptr::null(), stride, &mut self.bgra)?;
        }
        bgra_frame(self.width, self.height, stride as usize, &self.bgra).map_err(|_| E_UNEXPECTED.into())
    }
}
