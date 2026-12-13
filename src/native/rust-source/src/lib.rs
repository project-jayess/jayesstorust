mod exports;
mod iterator_type;
mod metadata_project;
mod module_files;
mod registry;
mod registry_fetch;
mod signature;
mod use_tree;

use serde_json::json;

pub fn rust_signatures(directory: &str) -> String {
    match module_files::CrateModules::open(directory).and_then(exports::resolve_exports) {
        Ok(functions) => json!({ "functions": functions }).to_string(),
        Err(error) => json!({ "error": error }).to_string(),
    }
}

pub fn registry_signatures(
    package: &str,
    requirement: &str,
    manifest: &str,
    output: &str,
    features: &str,
    defaults: bool,
) -> String {
    match registry::lookup(package, requirement, manifest).and_then(|lookup| {
        let source = match lookup {
            registry::Lookup::Cached(source) => source,
            registry::Lookup::NeedsCargo { diagnostic, .. } if output.is_empty() => {
                return Err(diagnostic)
            }
            registry::Lookup::NeedsCargo { version, .. } => registry_fetch::fetch(
                package,
                requirement,
                version.as_ref(),
                output,
                features,
                defaults,
            )?,
        };
        let directory = source
            .directory
            .to_str()
            .ok_or("Cargo registry source path is not UTF-8")?;
        let functions = exports::resolve_exports(module_files::CrateModules::open(directory)?)?;
        Ok(json!({ "version": source.version.to_string(), "functions": functions }))
    }) {
        Ok(result) => result.to_string(),
        Err(error) => json!({ "error": error }).to_string(),
    }
}
