import { join } from "jayess:array";
import { configPairsRuntime } from "../rust/config-pairs-runtime.js";
import { dotenvRuntime } from "../rust/dotenv-runtime.js";
import { iniRuntime } from "../rust/ini-runtime.js";

export function runtimeConfigText() {
  return join([configPairsRuntime, dotenvRuntime, iniRuntime, `
fn config_dictionary(fields: BTreeMap<&str, &str>) -> V {
    V::dictionary(fields.into_iter().map(|(key, value)| (key.to_owned(), V::text(value))).collect())
}

fn string_fields(values: &BTreeMap<String, V>, message: &str) -> BTreeMap<String, String> {
    values.iter().map(|(key, value)| {
        let V::Text(value) = value else { fault(message); };
        (key.clone(), value.to_string())
    }).collect()
}

pub fn dotenv_parse(args: Vec<V>) -> V {
    config_dictionary(parse_dotenv(text(&args[0])).unwrap_or_else(|error| fault(&error)))
}

pub fn dotenv_stringify(args: Vec<V>) -> V {
    let fields = with_object_fields(&args[0], |fields| string_fields(fields, "dotenv.stringify requires string values"));
    V::text(format_dotenv(&fields).unwrap_or_else(|error| fault(error)))
}

pub fn ini_parse(args: Vec<V>) -> V {
    let (root, sections) = parse_ini(text(&args[0])).unwrap_or_else(|error| fault(&error));
    let entries = root.into_iter().map(|(key, value)| (key.to_owned(), V::text(value)))
        .chain(sections.into_iter().map(|(name, fields)| (name.to_owned(), config_dictionary(fields))));
    V::dictionary(entries.collect())
}

pub fn ini_getValue(args: Vec<V>) -> V {
    let value = object_get(args);
    if matches!(value, V::Text(_)) { value } else { V::Null }
}

pub fn ini_getSection(args: Vec<V>) -> V {
    let value = object_get(args);
    if matches!(value, V::Dictionary(_)) { value } else { V::Null }
}

pub fn ini_stringify(args: Vec<V>) -> V {
    let invalid = "ini.stringify requires string values or string-valued sections";
    let (root, sections) = with_object_fields(&args[0], |fields| {
        let mut root = IniPairs::new();
        let mut sections = IniSections::new();
        for (key, value) in fields {
            match value {
                V::Text(value) => { root.insert(key.clone(), value.to_string()); }
                V::Record(_) | V::Dictionary(_) | V::Instance(_) => {
                    sections.insert(key.clone(), with_object_fields(value, |fields| string_fields(fields, invalid)));
                }
                _ => fault(invalid),
            }
        }
        (root, sections)
    });
    V::text(format_ini(root, sections).unwrap_or_else(|error| fault(error)))
}
`], "");
}
