import { expressUploadFiles } from "./express-upload-files.js";

export const expressMultipart = `${expressUploadFiles}
#[derive(Clone)]
struct ExpressUploadLimits {
    directory: std::path::PathBuf,
    files: usize,
    file_bytes: u64,
    field_bytes: usize,
}

fn express_upload_ingest(directory: &str, files: f64, file_bytes: f64, field_bytes: f64, id: fn() -> String)
    -> Option<ExpressIngest> {
    let directory = std::fs::canonicalize(directory).ok()?;
    if !directory.is_dir() || directory.to_str().is_none() { return None; }
    let limits = ExpressUploadLimits { directory, files: express_positive(files)? as usize,
        file_bytes: express_positive(file_bytes)?.into(), field_bytes: express_positive(field_bytes)? as usize };
    Some(std::sync::Arc::new(move |body, mime, maximum| {
        Box::pin(express_receive_upload(body, mime, maximum, limits.clone(), id))
    }))
}

async fn express_receive_upload(body: ExpressBody, mime: String, maximum: usize, limits: ExpressUploadLimits,
    id: fn() -> String) -> Result<JayessHttpUploads, u16> {
    use jayess_futures_core::Stream as _;
    let boundary = jayess_multer::parse_boundary(&mime).map_err(|_| 400_u16)?;
    let mut upstream = ExpressUploadRead::new(body);
    let size = jayess_multer::SizeLimit::new().whole_stream(maximum as u64).per_field(limits.file_bytes.max(limits.field_bytes as u64));
    let multipart = jayess_multer::Multipart::with_constraints(upstream.clone(), boundary, jayess_multer::Constraints::new().size_limit(size));
    let uploads = express_upload_parts(multipart, &limits, id).await?;
    // Consume the epilogue through the same limited stream to cover the entire request.
    while let Some(chunk) = std::future::poll_fn(|context| std::pin::Pin::new(&mut upstream).poll_next(context)).await {
        chunk.map_err(|error| express_body_status(error.as_ref()))?;
    }
    Ok(uploads)
}

#[derive(Clone)]
struct ExpressUploadRead(std::sync::Arc<std::sync::Mutex<express_body_util::BodyDataStream<ExpressBody>>>);

impl ExpressUploadRead {
    fn new(body: ExpressBody) -> Self { Self(std::sync::Arc::new(std::sync::Mutex::new(express_body_util::BodyDataStream::new(body)))) }
}

impl jayess_futures_core::Stream for ExpressUploadRead {
    type Item = Result<express_hyper::body::Bytes, Box<dyn std::error::Error + Send + Sync>>;

    fn poll_next(self: std::pin::Pin<&mut Self>, context: &mut std::task::Context<'_>) -> std::task::Poll<Option<Self::Item>> {
        std::pin::Pin::new(&mut *self.0.lock().expect("Express multipart input")).poll_next(context)
    }
}

fn express_multipart_error(error: jayess_multer::Error) -> u16 {
    match error {
        jayess_multer::Error::FieldSizeExceeded { .. } | jayess_multer::Error::StreamSizeExceeded { .. } => 413,
        error => express_body_status(&error),
    }
}
`;
