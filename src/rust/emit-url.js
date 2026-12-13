import { emitAggregate } from "./emit-object.js";
import { emitUrlFields } from "./emit-url-parts.js";
import { formatUrlParts, getUrlQuery, joinUrlPath, parseUrlParts, setUrlQuery, urlFields } from "./url-runtime.js";

const owned = (value) => `std::rc::Rc::<str>::from(${value})`;

export function emitUrl(operation, [first, second, third], type) {
  switch (operation) {
    case "url.parse":
      return `{ let url = ${first}; ${parseUrlParts}
        let (scheme, host, path, query, fragment) = parse_url(&url);
        ${emitAggregate(urlFields.map(owned))} }`;
    case "url.format":
      return `{ let parts = ${first}; ${formatUrlParts}
        ${owned(`format_url(${emitUrlFields(type)})`)} }`;
    case "url.joinPath":
      return `{ ${parseUrlParts} ${formatUrlParts} ${joinUrlPath}
        ${owned(`join_url_path(&${first}, &${second})`)} }`;
    case "url.getQuery":
      return `{ ${parseUrlParts} ${getUrlQuery}
        get_url_query(&${first}, &${second}).map(std::rc::Rc::<str>::from) }`;
    case "url.setQuery":
      return `{ ${parseUrlParts} ${formatUrlParts} ${setUrlQuery}
        ${owned(`set_url_query(&${first}, &${second}, &${third})`)} }`;
    default: throw new TypeError(`Unsupported URL intrinsic: ${operation}`);
  }
}
