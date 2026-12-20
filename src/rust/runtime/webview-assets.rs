use crate::jayess_webview_byte_range as byte_range;
use jayess_webview_percent::{percent_decode_str, utf8_percent_encode, AsciiSet, CONTROLS};
use jayess_browser_http::{header, Method, Request, Response, StatusCode};
use std::{borrow::Cow, collections::BTreeMap, rc::Rc, sync::RwLock};

const INLINE: &str = "__jayess_inline__.html";
const ENCODE_PATH: &AsciiSet = &CONTROLS
    .add(b' ')
    .add(b'%')
    .add(b'"')
    .add(b'<')
    .add(b'>')
    .add(b'?')
    .add(b'#');

#[derive(Clone, Copy)]
pub(crate) struct Asset {
    mime: &'static str,
    bytes: &'static [u8],
}

pub(crate) fn pack_asset((mime, bytes): (&'static str, &'static [u8])) -> Rc<Asset> {
    Rc::new(Asset { mime, bytes })
}

pub(crate) struct Assets {
    files: BTreeMap<String, Asset>,
    inline: RwLock<String>,
    inline_path: String,
}

fn valid_path(path: &str) -> bool {
    !path.contains('\\')
        && !path.chars().any(char::is_control)
        && path.split('/').all(|part| !matches!(part, "" | "." | ".."))
}

impl Assets {
    pub(crate) fn new(files: Vec<(&str, Rc<Asset>)>) -> Self {
        let mut result = BTreeMap::new();
        for (path, asset) in files {
            assert!(valid_path(path), "Invalid WebView asset path '{path}'");
            result.insert(path.to_owned(), *asset);
        }
        let mut inline_path = INLINE.to_owned();
        while result.contains_key(&inline_path) {
            inline_path.insert(0, '_');
        }
        Self {
            files: result,
            inline: RwLock::default(),
            inline_path,
        }
    }

    pub(crate) fn page(&self, path: &str) -> Option<String> {
        let asset = self.files.get(path)?;
        (asset.mime == "text/html").then(|| utf8_percent_encode(path, ENCODE_PATH).to_string())
    }

    pub(crate) fn inline(&self, html: &str) -> &str {
        *self.inline.write().unwrap() = html.to_owned();
        &self.inline_path
    }

    pub(crate) fn respond(&self, request: Request<Vec<u8>>) -> Response<Cow<'static, [u8]>> {
        let method = request.method();
        if method != Method::GET && method != Method::HEAD {
            return response(
                StatusCode::METHOD_NOT_ALLOWED,
                "text/plain",
                Cow::Borrowed(b"Method unavailable"),
            );
        }
        let path = request.uri().path().strip_prefix('/').unwrap_or("");
        let path = percent_decode_str(path).decode_utf8();
        let mut asset = match path.as_deref() {
            Ok(path) if path == self.inline_path => response(
                StatusCode::OK,
                "text/html; charset=utf-8",
                Cow::Owned(self.inline.read().unwrap().as_bytes().to_vec()),
            ),
            Ok(path) => match self.files.get(path) {
                Some(file) => {
                    let (status, bytes, range) = byte_range::select(request.headers(), file.bytes);
                    let mut reply = response(status, file.mime, bytes);
                    reply
                        .headers_mut()
                        .insert(header::ACCEPT_RANGES, "bytes".parse().unwrap());
                    if let Some(range) = range {
                        reply
                            .headers_mut()
                            .insert(header::CONTENT_RANGE, range.parse().unwrap());
                    }
                    reply
                }
                None => not_found(),
            },
            Err(_) => not_found(),
        };
        if method == Method::HEAD {
            *asset.body_mut() = Cow::Borrowed(b"");
        }
        asset
    }
}

fn response(
    status: StatusCode,
    mime: &str,
    bytes: Cow<'static, [u8]>,
) -> Response<Cow<'static, [u8]>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, mime)
        .header(header::CONTENT_LENGTH, bytes.len())
        .header(header::CACHE_CONTROL, "no-store")
        .body(bytes)
        .expect("valid WebView asset response")
}

fn not_found() -> Response<Cow<'static, [u8]>> {
    response(
        StatusCode::NOT_FOUND,
        "text/plain",
        Cow::Borrowed(b"Asset not found"),
    )
}
