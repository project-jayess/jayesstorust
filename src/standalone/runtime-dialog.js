export const runtimeDialog = `
use crate::jayess_dialog::{self as dialog_host, Message as DialogMessage, Picker as DialogPicker};

fn dialog_result<T>(operation: &str, result: Result<T, &'static str>) -> T {
    result.unwrap_or_else(|error| fault(&format!("dialog.{operation}: {error}")))
}

fn dialog_text(fields: &BTreeMap<String, V>, key: &str) -> Option<String> {
    fields.get(key).map(|value| text(value).to_owned())
}

fn dialog_filters(value: &V) -> Vec<(String, Vec<String>)> {
    if matches!(value, V::Null) { return Vec::new(); }
    with_items(value, |items| items.iter().map(|item| with_object_fields(item, |fields| {
        let name = text(&desktop_field(fields, "name")).to_owned();
        let extensions = with_items(&desktop_field(fields, "extensions"), |extensions| {
            extensions.iter().map(|value| text(value).to_owned()).collect()
        });
        (name, extensions)
    })).collect())
}

fn dialog_pick(args: Vec<V>, operation: &'static str, action: &'static str) -> V {
    captured_task(args, move |args| async move {
        let (options, action) = with_object_fields(&args[0], |fields| {
            let multiple = action == "open" && fields.get("multiple").is_some_and(desktop_boolean);
            (DialogPicker { title: dialog_text(fields, "title"), directory: dialog_text(fields, "defaultPath"),
                filename: dialog_text(fields, "defaultName"), filters: dialog_filters(&desktop_field(fields, "filters")) },
             if multiple { "multiple" } else { action })
        });
        let paths = dialog_result(operation, dialog_host::pick(options, action));
        match paths {
            Some(paths) if action == "multiple" && !paths.is_empty() => V::sequence(paths.into_iter().map(V::text).collect()),
            Some(paths) => paths.into_iter().next().map_or(V::Null, V::text),
            None => V::Null,
        }
    })
}

pub fn dialog_openFile(args: Vec<V>) -> V { dialog_pick(args, "openFile", "open") }
pub fn dialog_saveFile(args: Vec<V>) -> V { dialog_pick(args, "saveFile", "save") }
pub fn dialog_openDirectory(args: Vec<V>) -> V { dialog_pick(args, "openDirectory", "directory") }
pub fn dialog_message(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        let options = with_object_fields(&args[0], |fields| DialogMessage {
            title: dialog_text(fields, "title"), message: dialog_text(fields, "message"),
            detail: dialog_text(fields, "detail"), kind: dialog_text(fields, "kind"), buttons: dialog_text(fields, "buttons"),
        });
        V::text(dialog_result("message", dialog_host::message(options)))
    })
}
`;
