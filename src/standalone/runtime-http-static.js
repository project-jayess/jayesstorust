import { join } from "jayess:array";
import { httpStaticPathRuntime } from "../rust/http-static-path-runtime.js";

export function runtimeHttpStatic(alias) {
  return join(["use ", alias, " as http_cap_std;\n", httpStaticPathRuntime, `
struct HttpFileRoot {
    directory: http_cap_std::fs::Dir,
    index: String,
    cache: Option<String>,
    fallthrough: bool,
}

fn static_http_status(reply: V, status: f64, message: &str) -> V {
    http_sendText(vec![reply, V::text(message), V::record(vec![("status", V::Number(status))])])
}

fn static_http_response(root: &HttpFileRoot, request: &V, reply: V) -> V {
    let missing = |reply| if root.fallthrough { V::Null } else { http_notFound(vec![reply]) };
    if !matches!(text(&http_field(request, "method")), "GET" | "HEAD") { return missing(reply); }
    let Some(mut path) = static_relative_path(text(&http_field(request, "url"))) else {
        return static_http_status(reply, 400.0, "Invalid path");
    };
    if root.directory.is_dir(&path) {
        if root.index.is_empty() { return missing(reply); }
        path.push(&root.index);
    }
    if !root.directory.is_file(&path) { return missing(reply); }
    let file = match root.directory.open(&path) {
        Ok(file) => file,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return missing(reply),
        Err(_) => return static_http_status(reply, 500.0, "File read failed"),
    };
    if !file.metadata().is_ok_and(|metadata| metadata.is_file()) { return missing(reply); }
    let reply = http_reply(&reply);
    let mut reply = reply.borrow_mut();
    if reply.ended { return V::Null; }
    if let Some(cache) = &root.cache { reply.headers.insert("cache-control".to_owned(), cache.clone()); }
    let mime = mime_lookup_path(&path.to_string_lossy());
    reply.headers.insert("content-type".to_owned(), mime.to_owned());
    reply.stream = Some((native_http_reader(file.into_std()), 8192));
    reply.ended = true;
    V::Null
}

fn static_http_options(input: Option<&V>) -> (String, Option<String>) {
    let Some(input) = input else { return ("index.html".to_owned(), None); };
    let V::Record(options) = input else { fault("Static options require a fixed object"); };
    let options = options.borrow();
    if options.keys().any(|name| !matches!(name.as_str(), "index" | "cacheControl")) { fault("Invalid static option"); }
    let index = options.get("index").map_or("index.html", text);
    if !safe_static_component(index) || index.contains(['/', '%']) { fault("http.serveStatic: expected a single index filename"); }
    let cache = options.get("cacheControl").filter(|value| !matches!(value, V::Null)).map(text);
    if cache.is_some_and(|value| !value.bytes().all(|byte| matches!(byte, b'\\t' | b' '..=b'~'))) {
        fault("http.serveStatic: invalid cacheControl value");
    }
    (index.to_owned(), cache.map(str::to_owned))
}

fn static_http_handler(args: Vec<V>, fallthrough: bool) -> V {
    let (index, cache) = static_http_options(args.get(1));
    let directory = io_result(http_cap_std::fs::Dir::open_ambient_dir(text(&args[0]), http_cap_std::ambient_authority()), "http.serveStatic");
    let root = V::native_value("httpFileRoot", HttpFileRoot { directory, index, cache, fallthrough });
    V::closure(vec![Capture::Value(root)], 2, 2, |captures, args| {
        let root = native_payload::<HttpFileRoot>(&captures[0].value(), "httpFileRoot");
        static_http_response(&root, &args[0], args[1].clone())
    })
}

pub fn http_serveStatic(args: Vec<V>) -> V { static_http_handler(args, false) }
pub fn http_serveFiles(args: Vec<V>) -> V { http_serveStatic(args) }
`], "");
}

export const runtimeExpressStatic = `
#[allow(non_snake_case)]
pub fn express_serveStatic(args: Vec<V>) -> V {
    let handler = static_http_handler(args, true);
    V::closure(vec![Capture::Value(handler)], 2, 2, |captures, args| {
        let V::Callable(handler) = captures[0].value() else { unreachable!("Static HTTP handler"); };
        let reply = native_payload::<ExpressReplyView>(&args[1], "expressReply");
        handler.invoke(vec![args[0].clone(), reply.0.clone()])
    })
}
`;
