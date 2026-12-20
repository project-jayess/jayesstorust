export function runtimeConfig() {
  return `
fn config_object(value: &V, operation: &str) -> JsonValue {
    let expected = format!("{operation}: expected a configuration object");
    let data = json_data(value, &expected);
    if !matches!(data.as_ref(), JayessJson::Object(_)) { fault(&expected); }
    data
}

fn load_config(path: &str, operation: &str, parse: fn(Vec<V>) -> V) -> V {
    let source = io_result(fs::read_to_string(path), operation);
    V::Json(config_object(&parse(vec![V::text(source)]), operation))
}

macro_rules! config_file_loader {
    ($sync:ident, $task:ident, $name:literal, $load:expr) => {
        pub fn $sync(args: Vec<V>) -> V { ($load)(text(&args[0]), $name) }
        pub fn $task(args: Vec<V>) -> V { captured_task(args, |args| async move { $sync(args) }) }
    };
}

macro_rules! config_format_loader {
    ($sync:ident, $task:ident, $name:literal, $parser:ident) => {
        config_file_loader!($sync, $task, $name, |path, operation| load_config(path, operation, $parser));
    };
}

config_format_loader!(config_loadJsonSync, config_loadJson, "config.loadJsonSync", json_parse);
config_format_loader!(config_loadIniSync, config_loadIni, "config.loadIniSync", ini_parse);
config_format_loader!(config_loadDotenvSync, config_loadDotenv, "config.loadDotenvSync", dotenv_parse);

pub fn config_merge(args: Vec<V>) -> V {
    let base = config_object(&args[0], "config.merge");
    let overlay = config_object(&args[1], "config.merge");
    let (JayessJson::Object(base), JayessJson::Object(overlay)) = (base.as_ref(), overlay.as_ref()) else { unreachable!() };
    let mut merged = base.clone();
    merged.extend(overlay.iter().map(|(key, value)| (key.clone(), value.clone())));
    V::Json(Rc::new(JayessJson::Object(merged)))
}

fn config_lookup(args: &[V], operation: &str) -> Option<JsonValue> {
    let config = config_object(&args[0], operation);
    let JayessJson::Object(fields) = config.as_ref() else { unreachable!() };
    fields.get(text(&args[1])).cloned()
}

pub fn config_get(args: Vec<V>) -> V {
    let fallback = json_data(&args[2], "config.get: expected a JSON-compatible fallback");
    V::Json(config_lookup(&args, "config.get").unwrap_or(fallback))
}

pub fn config_requireKey(args: Vec<V>) -> V {
    V::Json(config_lookup(&args, "config.requireKey").unwrap_or_else(|| {
        fault(&format!("config.requireKey: missing key {}", text(&args[1])))
    }))
}
`;
}
