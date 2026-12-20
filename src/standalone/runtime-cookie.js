import { join } from "jayess:array";
import { cookieFormatting, cookieName, cookieParsing } from "../rust/cookie-runtime.js";

export function runtimeCookie() {
  return join([cookieName, cookieParsing, cookieFormatting, `
pub fn cookie_parse(args: Vec<V>) -> V {
    let header = match &args[0] {
        V::Null => "",
        value => text(value),
    };
    V::dictionary(cookie_pairs(header).map(|(name, value)| (name.to_owned(), V::text(value))).collect())
}

pub fn cookie_get(args: Vec<V>) -> V {
    let headers = with_object_fields(&args[0], |fields| fields.get("headers").cloned())
        .unwrap_or_else(|| fault("cookie.get requires a request with headers"));
    let name = text(&args[1]);
    with_object_fields(&headers, |headers| {
        headers.get("cookie").and_then(|header| cookie_pairs(text(header)).filter(|(key, _)| *key == name).last())
            .map_or(V::Null, |(_, value)| V::text(value))
    })
}

fn cookie_option_text(value: V) -> Rc<str> {
    let V::Text(value) = value else { fault("Expected a string cookie option"); };
    value
}

fn cookie_option_flag(value: V) -> bool {
    let V::Bool(value) = value else { fault("Expected a boolean cookie option"); };
    value
}

fn read_cookie_options(value: &V) -> CookieOptions {
    let mut options = CookieOptions::default();
    for (key, value) in ordered_record_entries(value) {
        match key.as_str() {
            "path" => options.path = Some(cookie_option_text(value)),
            "domain" => options.domain = Some(cookie_option_text(value)),
            "maxAge" => options.max_age = Some(number(&value)),
            "expires" => options.expires = Some(cookie_option_text(value)),
            "httpOnly" => options.http_only = cookie_option_flag(value),
            "secure" => options.secure = cookie_option_flag(value),
            "sameSite" => options.same_site = Some(cookie_option_text(value)),
            _ => fault(&format!("Unknown cookie option '{key}'")),
        }
    }
    options
}

pub fn cookie_serialize(args: Vec<V>) -> V {
    let options = read_cookie_options(&args[2]);
    let header = format_cookie(text(&args[0]), text(&args[1]), &options).unwrap_or_else(|error| {
        fault(&format!("cookie.serialize: {error}"))
    });
    V::text(header)
}
`], "");
}
