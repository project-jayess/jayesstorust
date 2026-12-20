export const expressUploadFiles = `
async fn express_upload_parts(mut multipart: jayess_multer::Multipart<'_>, limits: &ExpressUploadLimits,
    id: fn() -> String) -> Result<JayessHttpUploads, u16> {
    let mut output = JayessHttpUploads::default();
    let mut field_count = 0;
    while let Some(mut field) = multipart.next_field().await.map_err(express_multipart_error)? {
        let name = field.name().ok_or(400_u16)?.to_owned();
        if field.file_name().is_some() {
            if output.files.len() == limits.files { return Err(413); }
            output.files.push(express_store_upload(field, name, limits, id).await?);
        } else {
            field_count += 1;
            if field_count > 128 { return Err(413); }
            let mut value = Vec::new();
            while let Some(bytes) = field.chunk().await.map_err(express_multipart_error)? {
                if bytes.len() > limits.field_bytes - value.len() { return Err(413); }
                value.extend_from_slice(&bytes);
            }
            output.fields.insert(name, String::from_utf8(value).map_err(|_| 400_u16)?);
        }
    }
    Ok(output)
}

async fn express_store_upload(mut field: jayess_multer::Field<'_>, name: String, limits: &ExpressUploadLimits,
    id: fn() -> String) -> Result<JayessHttpUpload, u16> {
    use express_tokio::io::AsyncWriteExt as _;
    let path = limits.directory.join(id());
    let file = std::fs::OpenOptions::new().write(true).create_new(true).open(&path).map_err(|_| 500_u16)?;
    let mut part = JayessHttpUpload { field: name, filename: field.file_name().unwrap_or_default().to_owned(),
        content_type: field.content_type().map_or_else(|| "application/octet-stream".to_owned(), ToString::to_string), path, size: 0 };
    let mut file = express_tokio::fs::File::from_std(file);
    while let Some(bytes) = field.chunk().await.map_err(express_multipart_error)? {
        if bytes.len() as u64 > limits.file_bytes - part.size { return Err(413); }
        file.write_all(&bytes).await.map_err(|_| 500_u16)?;
        part.size += bytes.len() as u64;
    }
    file.flush().await.map_err(|_| 500_u16)?;
    Ok(part)
}
`;
