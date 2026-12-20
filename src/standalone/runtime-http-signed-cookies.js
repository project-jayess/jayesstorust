import { join } from "jayess:array";
import { httpSignedCookieRuntime } from "../rust/http-signed-cookie-runtime.js";

export function runtimeHttpSignedCookies(alias, server) {
  return join(["\nmod http_signed_cookie_runtime {\nuse super::*;\nuse ", alias, " as jayess_ring;\n", httpSignedCookieRuntime, `
fn signed_text(value: Result<String, &'static str>, operation: &str) -> V {
    V::text(value.unwrap_or_else(|error| fault(&format!("{operation}: {error}"))))
}

pub fn http_signSession(args: Vec<V>) -> V {
    signed_text(sign(text(&args[0]), text(&args[1])), "http.signSession")
}

fn verify_http_session(signed: &V, secret: &V, operation: &str) -> V {
    let supplied = (!matches!(signed, V::Null)).then(|| text(signed));
    verify(supplied, text(secret)).unwrap_or_else(|error| fault(&format!("{operation}: {error}")))
        .map_or(V::Null, V::text)
}

pub fn http_verifySession(args: Vec<V>) -> V { verify_http_session(&args[0], &args[1], "http.verifySession") }

pub fn http_getSignedCookie(args: Vec<V>) -> V {
    let signed = cookie_get(args[..2].to_vec());
    verify_http_session(&signed, &args[2], "http.getSignedCookie")
}
`, server ? `
pub fn http_setSignedCookie(args: Vec<V>) -> V {
    let signed = signed_text(sign_for_cookie(text(&args[2]), text(&args[3])), "http.setSignedCookie");
    cookie_set(vec![args[0].clone(), args[1].clone(), signed, args[4].clone()])
}
` : "", "\n}\npub use self::http_signed_cookie_runtime::*;\n"], "");
}
