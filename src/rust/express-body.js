import { percentDecoding } from "./percent-codec.js";

export const expressBodyRuntime = `
type ExpressFields = std::collections::BTreeMap<String, String>;

fn express_url_fields(input: &str, lenient: bool) -> Result<ExpressFields, ()> {
    let decode = ${percentDecoding(true, "return Err(());", "", true)};
    let field = |value: &str| decode(value).or_else(|_| if lenient { Ok(value.to_owned()) } else { Err(()) });
    input.split('&').filter(|part| !part.is_empty()).map(|pair| {
        let (key, value) = pair.split_once('=').unwrap_or((pair, ""));
        Ok((field(key)?, field(value)?))
    }).collect()
}

#[derive(Clone, Copy)]
enum ExpressBodyParser { Json, Form }

impl ExpressBodyParser {
    fn accepts(self, content_type: &str) -> bool {
        let mime = content_type.split(';').next().unwrap_or("").trim().to_ascii_lowercase();
        match self {
            Self::Json => mime == "application/json" || (mime.starts_with("application/") && mime.ends_with("+json")),
            Self::Form => mime == "application/x-www-form-urlencoded",
        }
    }

    fn parse(self, bytes: &[u8]) -> Option<std::rc::Rc<JayessJson>> {
        let input = std::str::from_utf8(bytes).ok()?;
        let data = match self {
            Self::Json => _jayess_read_json(input, true).ok()?,
            Self::Form => JayessJson::Object(express_url_fields(input, false).ok()?.into_iter()
                .map(|(key, value)| (key, std::rc::Rc::new(JayessJson::Text(value.into())))).collect()),
        };
        Some(std::rc::Rc::new(data))
    }
}
`;
