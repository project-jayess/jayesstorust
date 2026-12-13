use crate::{metadata_project::MetadataProject, registry::RegistrySource};
use semver::Version;
use serde_json::Value;
use std::{
    io,
    path::Path,
    process::{Command, Stdio},
};
use toml::{Table, Value as Toml};

const DEPENDENCY: &str = "jayess_fetch_dependency";

pub(crate) fn fetch(
    package: &str,
    requirement: &str,
    version: Option<&Version>,
    output: &str,
    features: &str,
    defaults: bool,
) -> Result<RegistrySource, String> {
    let selected = version.map_or_else(|| requirement.to_owned(), |version| format!("={version}"));
    let features: Vec<String> =
        serde_json::from_str(features).map_err(|error| error.to_string())?;
    let manifest = manifest(package, &selected, features, defaults)?;
    let project = MetadataProject::create(Path::new(output))?;
    project.write("Cargo.toml", &manifest)?;
    project.write("lib.rs", "")?;
    let result = metadata(&project.manifest()).and_then(|data| {
        dependency_source(&data, package, version).ok_or_else(|| {
            format!("Cargo did not report a source directory for '{package} {selected}'")
        })
    });
    project.clean()?;
    result
}

fn manifest(
    package: &str,
    version: &str,
    features: Vec<String>,
    defaults: bool,
) -> Result<String, String> {
    let mut manifest: Table = r#"
[package]
name = "jayess_registry_metadata"
version = "0.0.0"
edition = "2021"
publish = false

[workspace]

[lib]
path = "lib.rs"
"#
    .parse::<Table>()
    .map_err(|error| error.to_string())?;
    let dependency = Table::from_iter([
        ("package".to_owned(), Toml::String(package.to_owned())),
        ("version".to_owned(), Toml::String(version.to_owned())),
        ("default-features".to_owned(), Toml::Boolean(defaults)),
        (
            "features".to_owned(),
            Toml::Array(features.into_iter().map(Toml::String).collect()),
        ),
    ]);
    manifest.insert(
        "dependencies".to_owned(),
        Toml::Table(Table::from_iter([(
            DEPENDENCY.to_owned(),
            Toml::Table(dependency),
        )])),
    );
    Ok(manifest.to_string())
}

fn metadata(manifest: &Path) -> Result<Value, String> {
    let output = Command::new("cargo")
        .args(["metadata", "--format-version", "1", "--manifest-path"])
        .arg(manifest)
        .stdin(Stdio::null())
        .output()
        .map_err(|error| {
            if error.kind() == io::ErrorKind::NotFound {
                "Native compilation needs Rust. Cargo executable was not found on PATH. Install a Rust toolchain and verify with cargo --version and rustc --version.".to_owned()
            } else {
                format!("Cannot start Cargo metadata: {error}")
            }
        })?;
    if !output.status.success() {
        return Err(format!(
            "Cargo metadata failed:\n{}",
            String::from_utf8_lossy(&output.stderr).trim()
        ));
    }
    serde_json::from_slice(&output.stdout)
        .map_err(|error| format!("Invalid Cargo metadata: {error}"))
}

fn dependency_source(
    data: &Value,
    package: &str,
    version: Option<&Version>,
) -> Option<RegistrySource> {
    let resolve = &data["resolve"];
    let root_id = resolve["root"].as_str()?;
    let root = resolve["nodes"]
        .as_array()?
        .iter()
        .find(|node| node["id"].as_str() == Some(root_id))?;
    let dependency = root["deps"]
        .as_array()?
        .iter()
        .find(|entry| entry["name"].as_str() == Some(DEPENDENCY))?;
    let id = dependency["pkg"].as_str()?;
    let selected = data["packages"].as_array()?.iter().find(|entry| {
        entry["id"].as_str() == Some(id) && entry["name"].as_str() == Some(package)
    })?;
    let resolved = Version::parse(selected["version"].as_str()?).ok()?;
    if version.is_some_and(|expected| expected != &resolved) {
        return None;
    }
    let directory = Path::new(selected["manifest_path"].as_str()?)
        .parent()?
        .to_path_buf();
    Some(RegistrySource {
        version: resolved,
        directory,
    })
}
