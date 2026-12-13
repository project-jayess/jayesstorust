import { join } from "jayess:array";
import { formatUrlParts, getUrlQuery, joinUrlPath, parseUrlParts, setUrlQuery } from "../rust/url-runtime.js";

export function runtimeUrl() {
  return join([parseUrlParts, formatUrlParts, joinUrlPath, getUrlQuery, setUrlQuery, `
pub fn url_parse(args: Vec<V>) -> V {
    let (scheme, host, path, query, fragment) = parse_url(text(&args[0]));
    V::record(vec![("scheme", V::text(scheme)), ("host", V::text(host)), ("path", V::text(path)),
        ("query", V::text(query)), ("fragment", V::text(fragment))])
}

fn url_field<'a>(fields: &'a BTreeMap<String, V>, name: &str) -> &'a str {
    match fields.get(name) {
        None | Some(V::Null) => "",
        Some(V::Text(value)) => value,
        _ => fault(&format!("url.format requires a string or null '{name}' field")),
    }
}

pub fn url_format(args: Vec<V>) -> V {
    let V::Record(record) = &args[0] else { fault("url.format requires a URL parts object"); };
    let fields = record.borrow();
    let [scheme, host, path, query, fragment] =
        ["scheme", "host", "path", "query", "fragment"].map(|name| url_field(&fields, name));
    V::text(format_url(scheme, host, path, query, fragment))
}

pub fn url_joinPath(args: Vec<V>) -> V {
    V::text(join_url_path(text(&args[0]), text(&args[1])))
}

pub fn url_getQuery(args: Vec<V>) -> V {
    get_url_query(text(&args[0]), text(&args[1])).map(V::text).unwrap_or(V::Null)
}

pub fn url_setQuery(args: Vec<V>) -> V {
    V::text(set_url_query(text(&args[0]), text(&args[1]), text(&args[2])))
}
`], "");
}
