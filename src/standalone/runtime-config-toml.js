import { join } from "jayess:array";
import { configFormatRuntime } from "../rust/config-format.js";

export function runtimeConfigToml() {
  return join([configFormatRuntime, `
fn load_inferred_config(path: &str, operation: &str) -> V {
    let parser: fn(Vec<V>) -> V = match config_file_format(path) {
        Some("json") => json_parse,
        Some("toml") => toml_parse,
        Some("ini") => ini_parse,
        Some("env") => dotenv_parse,
        _ => fault(&format!("config.load: unsupported extension for {path}")),
    };
    load_config(path, operation, parser)
}

config_file_loader!(config_loadSync, config_load, "config.loadSync", load_inferred_config);
config_format_loader!(config_loadTomlSync, config_loadToml, "config.loadTomlSync", toml_parse);
`], "");
}
