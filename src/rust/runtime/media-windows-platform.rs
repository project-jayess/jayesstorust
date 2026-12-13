#![cfg(windows)]

use jayess_windows::{
    core::{implement, Result},
    Win32::{
        Foundation::RPC_E_CHANGED_MODE,
        Graphics::Dxgi::Common::DXGI_FORMAT_B8G8R8A8_UNORM,
        Media::MediaFoundation::{
            CLSID_MFMediaEngineClassFactory, IMFMediaEngine, IMFMediaEngineClassFactory,
            IMFMediaEngineNotify, IMFMediaEngineNotify_Impl, MFCreateAttributes, MFShutdown,
            MFStartup, MFSTARTUP_FULL, MF_MEDIA_ENGINE_AUDIOONLY, MF_MEDIA_ENGINE_CALLBACK,
            MF_MEDIA_ENGINE_EVENT_LOADEDDATA, MF_MEDIA_ENGINE_EVENT_SEEKED,
            MF_MEDIA_ENGINE_VIDEO_OUTPUT_FORMAT, MF_VERSION,
        },
        System::Com::{CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED},
    },
};
use std::sync::{atomic::{AtomicBool, Ordering}, Arc};

struct Apartment(bool);

impl Drop for Apartment {
    fn drop(&mut self) {
        if self.0 { unsafe { CoUninitialize() }; }
    }
}

pub(crate) struct Platform {
    _apartment: Apartment,
}

impl Platform {
    pub(crate) fn start() -> Result<Self> {
        let result = unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) };
        if result != RPC_E_CHANGED_MODE { result.ok()?; }
        let apartment = Apartment(result.is_ok());
        unsafe { MFStartup(MF_VERSION, MFSTARTUP_FULL)?; }
        Ok(Self { _apartment: apartment })
    }
}

impl Drop for Platform {
    fn drop(&mut self) {
        let _ = unsafe { MFShutdown() };
    }
}

#[implement(IMFMediaEngineNotify)]
struct Notify(Arc<AtomicBool>);

impl IMFMediaEngineNotify_Impl for Notify_Impl {
    fn EventNotify(&self, event: u32, _: usize, _: u32) -> Result<()> {
        if event == MF_MEDIA_ENGINE_EVENT_SEEKED.0 as u32 || event == MF_MEDIA_ENGINE_EVENT_LOADEDDATA.0 as u32 {
            self.0.store(true, Ordering::Release);
        }
        Ok(())
    }
}

pub(crate) fn engine(video: bool, redraw: Arc<AtomicBool>) -> Result<IMFMediaEngine> {
    let notify: IMFMediaEngineNotify = Notify(redraw).into();
    let mut attributes = None;
    unsafe {
        MFCreateAttributes(&mut attributes, 2)?;
        let attributes = attributes.expect("Media Foundation returned no attributes");
        attributes.SetUnknown(&MF_MEDIA_ENGINE_CALLBACK, &notify)?;
        if video {
            attributes.SetUINT32(&MF_MEDIA_ENGINE_VIDEO_OUTPUT_FORMAT, DXGI_FORMAT_B8G8R8A8_UNORM.0 as u32)?;
        }
        let factory: IMFMediaEngineClassFactory = CoCreateInstance(&CLSID_MFMediaEngineClassFactory, None, CLSCTX_INPROC_SERVER)?;
        factory.CreateInstance(if video { 0 } else { MF_MEDIA_ENGINE_AUDIOONLY.0 as u32 }, &attributes)
    }
}
