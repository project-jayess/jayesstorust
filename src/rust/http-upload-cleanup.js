export const httpUploadCleanup = `
#[derive(Default)]
struct JayessHttpUploads {
    fields: std::collections::BTreeMap<String, String>,
    files: Vec<JayessHttpUpload>,
}

struct JayessHttpUpload {
    field: String,
    filename: String,
    content_type: String,
    path: std::path::PathBuf,
    size: u64,
}

impl Drop for JayessHttpUpload {
    fn drop(&mut self) { let _ = std::fs::remove_file(&self.path); }
}
`;
