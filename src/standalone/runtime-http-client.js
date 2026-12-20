import { join } from "jayess:array";
import { httpClientTransport } from "../rust/http-client-transport.js";

export function runtimeHttpClient(alias) {
  return join(["\nmod http_client_runtime {\nuse super::*;\nuse ", alias, " as jayess_ureq;\n", httpClientTransport, `
use jayess_ureq::tls::{Certificate, RootCerts, TlsConfig, TlsProvider};

fn client_tls(url: &str, options: Option<&V>, operation: &str) -> TlsConfig {
    let mut roots = RootCerts::PlatformVerifier;
    if let Some(options) = options {
        let V::Record(options) = options else { fault("HTTP TLS options require a fixed object"); };
        let options = options.borrow();
        if options.keys().any(|key| key != "trustAnchors") { fault("Invalid HTTP client TLS option"); }
        if let Some(anchors) = options.get("trustAnchors") {
            if !url.starts_with("https://") { fault(&format!("{operation}: TLS options require HTTPS")); }
            let certificates = with_items(anchors, |items| items.iter().map(|item| {
                Certificate::from_pem(text(item).as_bytes())
                    .unwrap_or_else(|error| fault(&format!("{operation}: {error}")))
            }).collect::<Vec<_>>());
            if certificates.is_empty() { fault(&format!("{operation}: expected at least one trust anchor")); }
            roots = RootCerts::from(certificates);
        }
    }
    TlsConfig::builder().provider(TlsProvider::NativeTls).root_certs(roots).build()
}

fn http_request_data(options: &V, operation: &str) -> (TlsConfig, jayess_ureq::http::Request<Vec<u8>>, f64) {
    let V::Record(options) = options else { fault("http.request requires a fixed options object"); };
    let options = options.borrow();
    if options.keys().any(|name| !matches!(name.as_str(), "url" | "method" | "headers" | "body" | "timeoutMillis" | "tls")) {
        fault("Invalid HTTP request option");
    }
    let url = text(options.get("url").unwrap_or_else(|| fault("http.request requires a url field")));
    if !(url.starts_with("http://") || url.starts_with("https://")) { fault(&format!("{operation}: expected an HTTP or HTTPS URL")); }
    let method = options.get("method").map_or("GET", text);
    let request = jayess_ureq::http::Request::builder().method(method).uri(url);
    let request = if let Some(headers) = options.get("headers") {
        with_object_fields(headers, |headers| headers.iter().fold(request, |builder, (name, value)| {
            builder.header(name.as_str(), text(value))
        }))
    } else { request };
    let body = options.get("body").map_or_else(Vec::new, http_payload);
    let request = request.body(body).unwrap_or_else(|error| fault(&format!("{operation}: {error}")));
    (client_tls(url, options.get("tls"), operation), request, options.get("timeoutMillis").map_or(0.0, number))
}

fn http_request_task(args: Vec<V>, timed: bool, cancellable: bool, operation: &'static str) -> V {
    captured_task(args, move |args| async move {
        let token = cancellable.then(|| cancellation_token(&args[if timed { 2 } else { 1 }], operation));
        if let Some(reason) = token.and_then(|token| token.get()) {
            network_cutoff(JayessTaskOutcome::Cancelled(reason), operation, "request timed out");
        }
        let (tls, request, configured) = http_request_data(&args[0], operation);
        let limit = network_limit(configured, timed.then(|| &args[1]), operation);
        let deadline = network_deadline(limit, operation);
        if let Some(stopped) = jayess_task_outcome(Instant::now(), None, deadline, token) {
            network_cutoff(stopped, operation, "request timed out");
        }
        let config = jayess_http_agent_config(tls, limit);
        let worker = io_result(BackgroundResult::start(move || jayess_http_request(config, request)), operation);
        let (status, headers, body) = worker.wait_controlled(deadline, token, true).await
            .unwrap_or_else(|stopped| network_cutoff(stopped, operation, "request timed out"))
            .unwrap_or_else(|error| fault(&format!("{operation}: {error}")));
        V::record(vec![("statusCode", V::Number(status.into())), ("headers", http_text_headers(headers)), ("body", V::bytes(body))])
    })
}

pub fn http_request(args: Vec<V>) -> V { http_request_task(args, false, false, "http.request") }
pub fn http_requestWithTimeout(args: Vec<V>) -> V { http_request_task(args, true, false, "http.requestWithTimeout") }
pub fn http_requestWithCancellation(args: Vec<V>) -> V { http_request_task(args, false, true, "http.requestWithCancellation") }
pub fn http_requestWithTimeoutAndCancellation(args: Vec<V>) -> V {
    http_request_task(args, true, true, "http.requestWithTimeoutAndCancellation")
}
}
pub use self::http_client_runtime::*;
`], "");
}
