import { encodingExpression } from "../rust/encoding-expression.js";

export function runtimeFileHash() {
  const hex = encodingExpression("hexEncode", "", "", "");
  return `
fn hash_hex_value(digest: digest::Digest) -> V {
    let input = digest.as_ref();
    V::text(${hex})
}

fn hash_hex(algorithm: &'static digest::Algorithm, input: &[u8]) -> V {
    hash_hex_value(digest::digest(algorithm, input))
}

pub fn hash_sha1Text(args: Vec<V>) -> V { hash_hex(&digest::SHA1_FOR_LEGACY_USE_ONLY, text(&args[0]).as_bytes()) }
pub fn hash_sha256Text(args: Vec<V>) -> V { hash_hex(&digest::SHA256, text(&args[0]).as_bytes()) }
pub fn hash_sha1Bytes(args: Vec<V>) -> V { hash_hex(&digest::SHA1_FOR_LEGACY_USE_ONLY, &borrow_bytes(&args[0])) }
pub fn hash_sha256Bytes(args: Vec<V>) -> V { hash_hex(&digest::SHA256, &borrow_bytes(&args[0])) }

fn hash_file(args: &[V], algorithm: &'static digest::Algorithm, operation: &str) -> V {
    hash_hex(algorithm, &io_result(std::fs::read(text(&args[0])), operation))
}

pub fn hash_sha1FileSync(args: Vec<V>) -> V { hash_file(&args, &digest::SHA1_FOR_LEGACY_USE_ONLY, "hash.sha1FileSync") }
pub fn hash_sha256FileSync(args: Vec<V>) -> V { hash_file(&args, &digest::SHA256, "hash.sha256FileSync") }
pub fn hash_sha256TextFileSync(args: Vec<V>) -> V {
    let text = io_result(std::fs::read_to_string(text(&args[0])), "hash.sha256TextFileSync");
    hash_hex(&digest::SHA256, text.as_bytes())
}

macro_rules! deferred_hash {
    ($($async:ident => $sync:ident),+ $(,)?) => {
        $(pub fn $async(args: Vec<V>) -> V { captured_task(args, |args| async move { $sync(args) }) })+
    };
}
deferred_hash! {
    hash_sha1File => hash_sha1FileSync, hash_sha256File => hash_sha256FileSync, hash_sha256TextFile => hash_sha256TextFileSync,
}

fn hash_stream(args: Vec<V>, algorithm: &'static digest::Algorithm, operation: &'static str) -> V {
    captured_task(args, move |args| async move {
        let size = chunk_size(&args[1], operation).min(65536);
        let mut context = digest::Context::new(algorithm);
        loop {
            let bytes = stream_read_piece(&args[0], size, operation, None);
            if bytes.is_empty() { break; }
            context.update(&bytes);
        }
        hash_hex_value(context.finish())
    })
}

pub fn hash_streamSha1(args: Vec<V>) -> V { hash_stream(args, &digest::SHA1_FOR_LEGACY_USE_ONLY, "hash.streamSha1") }
pub fn hash_streamSha256(args: Vec<V>) -> V { hash_stream(args, &digest::SHA256, "hash.streamSha256") }
`;
}
