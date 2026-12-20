export const runtimeClipboard = `
fn clipboard_result<T>(operation: &str, result: Result<T, String>) -> T {
    result.unwrap_or_else(|error| fault(&format!("clipboard.{operation}: {error}")))
}

pub fn clipboard_readText(_: Vec<V>) -> V {
    clipboard_result("readText", crate::jayess_clipboard::read_text()).map_or(V::Null, V::text)
}
pub fn clipboard_writeText(args: Vec<V>) -> V {
    clipboard_result("writeText", crate::jayess_clipboard::write_text(text(&args[0])));
    V::Null
}
pub fn clipboard_clear(_: Vec<V>) -> V {
    clipboard_result("clear", crate::jayess_clipboard::clear());
    V::Null
}
`;
