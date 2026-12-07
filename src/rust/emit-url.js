import { emitAggregate } from "./emit-object.js";
import { emitUrlFields, formatUrlParts, parseUrlParts } from "./emit-url-parts.js";

const owned = (value) => `std::rc::Rc::<str>::from(${value})`;
const parse = (url) => `${parseUrlParts}
    let (scheme, host, path, query, fragment) = parse_url(&${url});`;
const pair = 'part.split_once(\'=\').unwrap_or((part, ""))';

export function emitUrl(operation, [first, second, third], type) {
  switch (operation) {
    case "url.parse":
      return `{ let url = ${first}; ${parse("url")}
        ${emitAggregate(["scheme", "host", "path", "query", "fragment"].map(owned))} }`;
    case "url.format":
      return `{ let parts = ${first}; let format_url = ${formatUrlParts};
        format_url(${emitUrlFields(type)}) }`;
    case "url.joinPath":
      return `{ let url = ${first}; let relative = ${second}; ${parse("url")}
        let format_url = ${formatUrlParts};
        let joined = if relative.starts_with('/') { relative.to_string() } else {
          let directory = path.rfind('/').map_or("", |index| &path[..=index]);
          format!("{directory}{relative}")
        };
        format_url(scheme, host, &joined, query, fragment)
      }`;
    case "url.getQuery":
      return `{ let url = ${first}; let key = ${second}; ${parse("url")}
        query.split('&').filter(|part| !part.is_empty()).find_map(|part| {
          let (name, value) = ${pair};
          (name == key.as_ref()).then(|| ${owned("value")})
        }) }`;
    case "url.setQuery":
      return `{ let url = ${first}; let key = ${second}; let value = ${third}; ${parse("url")}
        let format_url = ${formatUrlParts};
        let replacement = format!("{key}={value}");
        let mut parts: Vec<_> = if query.is_empty() { Vec::new() } else { query.split('&').collect() };
        if let Some(part) = parts.iter_mut().find(|part| {
          !part.is_empty() && ${pair}.0 == key.as_ref()
        }) {
          *part = &replacement;
        } else {
          parts.push(&replacement);
        }
        format_url(scheme, host, path, &parts.join("&"), fragment)
      }`;
    default: throw new TypeError(`Unsupported URL intrinsic: ${operation}`);
  }
}
