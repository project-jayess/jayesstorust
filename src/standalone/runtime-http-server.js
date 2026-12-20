import { join } from "jayess:array";
import { httpBodyRuntime } from "../rust/http-body-runtime.js";
import { httpStreamWriter } from "../rust/http-stream-writer.js";
import { httpPullReader, httpStreamControl } from "../rust/http-pull-reader.js";
import { httpRouteRuntime } from "../rust/http-route-runtime.js";
import { mimeRuntime } from "../rust/mime-runtime.js";
import { runtimeHttpTransport } from "./runtime-http-transport.js";
import { runtimeHttpDispatch } from "./runtime-http-dispatch.js";
import { runtimeHttpReply } from "./runtime-http-reply.js";
import { runtimeHttpSend } from "./runtime-http-send.js";
import { runtimeHttpRouting } from "./runtime-http-routing.js";
import { runtimeHttpStreaming } from "./runtime-http-streaming.js";
import { runtimeHttpStreamSource } from "./runtime-http-stream-source.js";
import { runtimeExpressStatic, runtimeHttpStatic } from "./runtime-http-static.js";
import { expressShared } from "../rust/express-shared.js";
import { expressWire } from "../rust/express-wire.js";
import { localJoinRuntime } from "../rust/local-join.js";
import { runtimeExpressApp } from "./runtime-express-app.js";
import { runtimeExpressLayers } from "./runtime-express-layers.js";
import { runtimeExpressListen } from "./runtime-express-listen.js";
import { runtimeExpressDispatch } from "./runtime-express-dispatch.js";
import { runtimeExpressReply } from "./runtime-express-reply.js";
import { runtimeExpressContext } from "./runtime-express-context.js";
import { runtimeExpressMiddleware, runtimeExpressSessions } from "./runtime-express-middleware.js";
import { expressMultipart } from "../rust/express-multipart.js";
import { runtimeExpressUploadView, runtimeExpressUpload } from "./runtime-express-upload.js";

export function runtimeHttpServer(serverAlias, pemAlias, capAlias, hostIo, express, sessions, uploads) {
  return join(["\nmod http_server_runtime {\nuse super::*;\nuse ", serverAlias, " as jayess_tiny_http;\nuse ", pemAlias,
    " as jayess_rustls_pemfile;\n", httpBodyRuntime, httpStreamWriter, httpPullReader, httpStreamControl, runtimeHttpTransport, runtimeHttpReply,
    runtimeHttpStreaming, runtimeHttpStreamSource(hostIo), capAlias === "" ? "" : runtimeHttpStatic(capAlias),
    mimeRuntime, runtimeHttpSend, httpRouteRuntime, runtimeHttpRouting, runtimeHttpDispatch,
    express ? join(["type JayessFuture<'a, T> = std::pin::Pin<Box<dyn std::future::Future<Output = T> + 'a>>;\n",
      localJoinRuntime, expressWire, expressShared, runtimeExpressApp, runtimeExpressLayers, runtimeExpressListen,
      runtimeExpressDispatch, runtimeExpressReply, runtimeExpressContext, runtimeExpressMiddleware,
      runtimeExpressUploadView, uploads ? join([expressMultipart, runtimeExpressUpload], "") : "",
      sessions ? runtimeExpressSessions : "", capAlias === "" ? "" : runtimeExpressStatic], "") : "", `
struct HttpServer {
    listener: RefCell<Option<jayess_tiny_http::Server>>,
    handler: RefCell<Option<Callable>>,
    maximum: usize,
}

impl NativeOwner for HttpServer {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        pending.extend(self.handler.borrow().as_ref().and_then(Callable::owner));
    }
}

fn http_server(value: &V) -> Rc<HttpServer> { native_payload(value, "httpServer") }

fn http_server_options(options: Option<&V>) -> (String, f64, usize, Option<jayess_tiny_http::SslConfig>) {
    let Some(options) = options else { return ("127.0.0.1".to_owned(), 0.0, 1048576, None); };
    let V::Record(options) = options else { fault("HTTP server options require a fixed object"); };
    let options = options.borrow();
    if options.keys().any(|name| !matches!(name.as_str(), "host" | "port" | "maxBodyBytes" | "tls")) {
        fault("Invalid HTTP server option");
    }
    let host = options.get("host").map_or("127.0.0.1", text).to_owned();
    let port = options.get("port").map_or(0.0, number);
    let max = options.get("maxBodyBytes").map_or(1048576.0, number);
    if max.fract() != 0.0 || max < 0.0 || max >= usize::MAX as f64 {
        fault("http.createServer: expected a nonnegative whole body size in range");
    }
    let tls = options.get("tls").map(server_tls);
    (host, port, max as usize, tls)
}

fn server_tls(value: &V) -> jayess_tiny_http::SslConfig {
    let V::Record(fields) = value else { fault("HTTP server TLS requires string certificate and privateKey fields"); };
    let fields = fields.borrow();
    if fields.len() != 2 || !fields.contains_key("certificate") || !fields.contains_key("privateKey") {
        fault("HTTP server TLS requires string certificate and privateKey fields");
    }
    let certificate = text(&fields["certificate"]).as_bytes().to_vec();
    let private_key = text(&fields["privateKey"]).as_bytes().to_vec();
    let checked = "http.createServer";
    let pkcs8 = io_result(jayess_rustls_pemfile::pkcs8_private_keys(&mut private_key.as_slice()), checked);
    if pkcs8.is_empty() && io_result(jayess_rustls_pemfile::rsa_private_keys(&mut private_key.as_slice()), checked).is_empty() {
        fault("http.createServer: expected an unencrypted PKCS#8 or RSA private key");
    }
    jayess_tiny_http::SslConfig { certificate, private_key }
}

pub fn http_createServer(args: Vec<V>) -> V {
    let handler = http_handler(&args[0], "http.createServer");
    create_http_server(handler, args.get(1))
}

fn create_http_server(handler: Callable, options: Option<&V>) -> V {
    let (host, port, maximum, tls) = http_server_options(options);
    let address = io_result(tcp_address(&host, port), "http.createServer");
    let listener = match tls {
        Some(tls) => jayess_tiny_http::Server::https(address, tls),
        None => jayess_tiny_http::Server::http(address),
    }.unwrap_or_else(|error| fault(&format!("http.createServer: {error}")));
    V::retained_native("httpServer", HttpServer {
        listener: RefCell::new(Some(listener)), handler: RefCell::new(Some(handler)), maximum,
    })
}

pub fn http_localPort(args: Vec<V>) -> V {
    let server = http_server(&args[0]);
    let listener = server.listener.borrow();
    let listener = listener.as_ref().unwrap_or_else(|| fault("http.localPort: server is closed"));
    let address = listener.server_addr().to_ip().unwrap_or_else(|| fault("http.localPort: expected a TCP server"));
    V::Number(address.port().into())
}

pub fn http_state(args: Vec<V>) -> V {
    V::text(if http_server(&args[0]).listener.borrow().is_some() { "listening" } else { "closed" })
}

pub fn http_close(args: Vec<V>) -> V {
    let server = http_server(&args[0]);
    server.listener.borrow_mut().take();
    server.handler.borrow_mut().take();
    V::Null
}

pub fn cookie_set(args: Vec<V>) -> V {
    let header = cookie_serialize(args[1..].to_vec());
    http_setHeader(vec![args[0].clone(), V::text("set-cookie"), header])
}
}\n
pub use self::http_server_runtime::*;
`], "");
}
