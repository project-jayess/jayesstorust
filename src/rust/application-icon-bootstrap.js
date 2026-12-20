export const iconBootstrapSource = `
#[cfg(windows)]
pub fn update(executable: &std::path::Path, icon: &super::resource::Icon<'_>) -> std::io::Result<()> {
    use std::ffi::c_void;
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn BeginUpdateResourceW(filename: *const u16, delete_existing: i32) -> *mut c_void;
        fn UpdateResourceW(file: *mut c_void, kind: usize, id: usize, language: u16, data: *const u8, length: u32) -> i32;
        fn EndUpdateResourceW(file: *mut c_void, discard: i32) -> i32;
    }
    let filename: Vec<_> = executable.as_os_str().encode_wide().chain([0]).collect();
    let file = unsafe { BeginUpdateResourceW(filename.as_ptr(), 0) };
    if file.is_null() { return Err(std::io::Error::last_os_error()); }
    let set_icon = |kind: u16, id, data: &[u8]| {
        // The pinned CEF bootstrap uses numeric resource IDs and en-US resources.
        let ok = unsafe { UpdateResourceW(file, kind.into(), id, 1033, data.as_ptr(), data.len() as u32) };
        if ok == 0 { return Err(std::io::Error::last_os_error()); }
        Ok(())
    };
    let changed = (|| {
        for (index, frame) in icon.frames.iter().enumerate() {
            set_icon(super::resource::RT_ICON, index + 1, frame)?;
        }
        set_icon(super::resource::RT_GROUP_ICON, 32512, &icon.group)
    })();
    let saved = unsafe { EndUpdateResourceW(file, i32::from(changed.is_err())) };
    changed?;
    if saved == 0 { return Err(std::io::Error::last_os_error()); }
    Ok(())
}

#[cfg(not(windows))]
pub fn update(_executable: &std::path::Path, _icon: &super::resource::Icon<'_>) -> std::io::Result<()> {
    Err(std::io::Error::other("Setting a Windows CEF launcher icon requires a Windows build host"))
}
`;
