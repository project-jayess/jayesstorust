import { mimeTypes } from "../stdlib/mime.js";
import { quotedString } from "./value-types.js";

const owned = (value) => `std::rc::Rc::<str>::from(${value})`;
const typePattern = (type) => type === "text/javascript" ? '"text/javascript" | "application/javascript"' : quotedString(type);
const mediaType = 'let media = input.split(\';\').next().unwrap_or("").trim().to_ascii_lowercase();';

export function emitMime(operation, input) {
  switch (operation) {
    case "mime.lookup": {
      const arms = mimeTypes.map(([type, extensions]) => `${extensions.map(quotedString).join(" | ")} => ${quotedString(type)},`);
      return `{
        let input = ${input};
        let name = input.trim().rsplit(['/', '\\\\']).next().unwrap_or("");
        let extension = name.rsplit_once('.').map_or(name, |(_, extension)| extension).to_ascii_lowercase();
        ${owned(`match extension.as_str() { ${arms.join(" ")} _ => "application/octet-stream" }`)}
      }`;
    }
    case "mime.extension": {
      const arms = mimeTypes.map(([type, [extension]]) => `${typePattern(type)} => ${quotedString(`.${extension}`)},`);
      return `{ let input = ${input}; ${mediaType}
        ${owned(`match media.as_str() { ${arms.join(" ")} _ => "" }`)}
      }`;
    }
    case "mime.isText":
      return `{ let input = ${input}; ${mediaType}
        media.starts_with("text/") || media.ends_with("+json") || media.ends_with("+xml") ||
        matches!(media.as_str(), "application/json" | "application/xml" | "application/javascript" | "application/toml")
      }`;
    case "mime.charset":
      return `{
        let input = ${input};
        let mut quoted = false;
        let mut escaped = false;
        let charset = input.split(|ch| {
          if escaped { escaped = false; return false; }
          if quoted && ch == '\\\\' { escaped = true; return false; }
          if ch == '"' { quoted = !quoted; }
          ch == ';' && !quoted
        }).skip(1).find_map(|parameter| {
          let (key, value) = parameter.split_once('=')?;
          if !key.trim().eq_ignore_ascii_case("charset") { return None; }
          let value = value.trim();
          let value = value.strip_prefix('"').and_then(|value| value.strip_suffix('"')).unwrap_or(value);
          Some(value.to_ascii_lowercase())
        }).unwrap_or_default();
        ${owned("charset")}
      }`;
    default: throw new TypeError(`Unsupported MIME intrinsic: ${operation}`);
  }
}
