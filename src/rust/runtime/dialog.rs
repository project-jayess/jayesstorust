#[derive(Default)]
pub(crate) struct Picker {
    pub(crate) title: Option<String>,
    pub(crate) directory: Option<String>,
    pub(crate) filename: Option<String>,
    pub(crate) filters: Vec<(String, Vec<String>)>,
}

#[derive(Default)]
pub(crate) struct Message {
    pub(crate) title: Option<String>,
    pub(crate) message: Option<String>,
    pub(crate) detail: Option<String>,
    pub(crate) kind: Option<String>,
    pub(crate) buttons: Option<String>,
}

#[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
mod host {
    use super::{Message, Picker};
    use jayess_rfd::{FileDialog, MessageButtons, MessageDialog, MessageDialogResult, MessageLevel};

    pub(super) fn pick(options: Picker, action: &str) -> Result<Option<Vec<std::path::PathBuf>>, &'static str> {
        let mut dialog = FileDialog::new();
        if let Some(title) = options.title { dialog = dialog.set_title(title); }
        if let Some(directory) = options.directory { dialog = dialog.set_directory(directory); }
        if let Some(filename) = options.filename { dialog = dialog.set_file_name(filename); }
        for (name, extensions) in options.filters { dialog = dialog.add_filter(name, &extensions); }
        Ok(match action {
            "multiple" => dialog.pick_files(),
            "open" => dialog.pick_file().map(|path| vec![path]),
            "save" => dialog.save_file().map(|path| vec![path]),
            "directory" => dialog.pick_folder().map(|path| vec![path]),
            _ => return Err("invalid picker action"),
        })
    }

    pub(super) fn message(options: Message) -> Result<&'static str, &'static str> {
        let kind = match options.kind.as_deref() {
            Some("warning") => MessageLevel::Warning,
            Some("error") => MessageLevel::Error,
            _ => MessageLevel::Info,
        };
        let buttons = match options.buttons.as_deref() {
            Some("okCancel") => MessageButtons::OkCancel,
            Some("yesNo") => MessageButtons::YesNo,
            Some("yesNoCancel") => MessageButtons::YesNoCancel,
            _ => MessageButtons::Ok,
        };
        let mut description = options.message.unwrap_or_default();
        if let Some(detail) = options.detail.filter(|text| !text.is_empty()) {
            if !description.is_empty() { description.push_str("\n\n"); }
            description.push_str(&detail);
        }
        let dialog = MessageDialog::new().set_title(options.title.unwrap_or_default())
            .set_description(description).set_level(kind).set_buttons(buttons);
        match dialog.show() {
            MessageDialogResult::Ok => Ok("ok"),
            MessageDialogResult::Cancel => Ok("cancel"),
            MessageDialogResult::Yes => Ok("yes"),
            MessageDialogResult::No => Ok("no"),
            _ => Err("unsupported native button result"),
        }
    }
}

#[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
mod host {
    use super::{Message, Picker};
    const UNAVAILABLE: &str = "native dialog host adapter is unavailable on this platform";

    pub(super) fn pick(_: Picker, _: &str) -> Result<Option<Vec<std::path::PathBuf>>, &'static str> {
        Err(UNAVAILABLE)
    }

    pub(super) fn message(_: Message) -> Result<&'static str, &'static str> {
        Err(UNAVAILABLE)
    }
}

pub(crate) fn pick(options: Picker, action: &str) -> Result<Option<Vec<String>>, &'static str> {
    if options.filters.iter().any(|(name, extensions)| name.is_empty() || extensions.is_empty() ||
        extensions.iter().any(|ext| ext.is_empty() || !ext.bytes().all(|byte|
            byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_')))) {
        return Err("filters require a name and plain filename extensions");
    }
    host::pick(options, action)?.map(|paths| paths.into_iter().map(|path|
        path.into_os_string().into_string().map_err(|_| "selected path is not UTF-8")
    ).collect()).transpose()
}

pub(crate) fn message(options: Message) -> Result<&'static str, &'static str> {
    if !matches!(options.kind.as_deref(), None | Some("info" | "warning" | "error" | "question")) {
        return Err("unsupported message kind");
    }
    if !matches!(options.buttons.as_deref(), None | Some("ok" | "okCancel" | "yesNo" | "yesNoCancel")) {
        return Err("unsupported message buttons");
    }
    host::message(options)
}
