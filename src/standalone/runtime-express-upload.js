export const runtimeExpressUploadView = `
fn express_upload_view(uploads: Option<&JayessHttpUploads>) -> (V, V) {
    let Some(uploads) = uploads else { return (V::dictionary(BTreeMap::new()), V::sequence(Vec::new())); };
    let fields = uploads.fields.iter().map(|(key, value)| (key.clone(), V::text(value))).collect();
    let files = uploads.files.iter().map(|file| V::record(vec![("field", V::text(&file.field)),
        ("filename", V::text(&file.filename)), ("contentType", V::text(&file.content_type)),
        ("path", V::text(file.path.to_string_lossy())), ("size", V::Number(file.size as f64))])).collect();
    (V::dictionary(fields), V::sequence(files))
}
`;

export const runtimeExpressUpload = `
pub fn express_multipart(args: Vec<V>) -> V {
    let options = express_middleware_options(&args[1..], &["maxFiles", "maxFileBytes", "maxFieldBytes"]);
    let ingest = express_upload_ingest(text(&args[0]), options.get("maxFiles").map_or(8.0, number),
        options.get("maxFileBytes").map_or(8_388_608.0, number), options.get("maxFieldBytes").map_or(65_536.0, number), uuid_random_v4)
        .unwrap_or_else(|| fault("Invalid Express multipart directory or limits"));
    V::native_value("expressUploads", ingest)
}
`;
