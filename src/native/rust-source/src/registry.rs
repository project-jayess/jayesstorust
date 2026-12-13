use semver::{Version, VersionReq};
use std::{
    collections::BTreeSet,
    env, fs,
    path::{Path, PathBuf},
};

pub(crate) struct RegistrySource {
    pub(crate) version: Version,
    pub(crate) directory: PathBuf,
}

pub(crate) enum Lookup {
    Cached(RegistrySource),
    NeedsCargo {
        version: Option<Version>,
        diagnostic: String,
    },
}

pub(crate) fn lookup(package: &str, requirement: &str, manifest: &str) -> Result<Lookup, String> {
    if package.is_empty()
        || !package
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
    {
        return Err(format!("invalid Cargo package name '{package}'"));
    }
    let exact = requirement
        .trim()
        .strip_prefix('=')
        .and_then(|value| Version::parse(value.trim()).ok());
    let lock = Path::new(manifest).with_file_name("Cargo.lock");
    let version = match exact {
        Some(version) => Some(version),
        None => locked_version(package, requirement, &lock)?,
    };
    let Some(version) = version else {
        return Ok(Lookup::NeedsCargo {
            version: None,
            diagnostic: format!(
                "Rust crate '{package}' needs an exact version or one matching crates.io entry in {} for transpile-only discovery. Use compileFile() to resolve it.",
                lock.display()
            ),
        });
    };
    if let Some(directory) = cached_source(package, &version)? {
        return Ok(Lookup::Cached(RegistrySource { version, directory }));
    }
    let diagnostic = format!(
        "Cargo source for '{package} {version}' is not cached. Use compileFile(), provide explicit Rust signatures, or populate the Cargo cache."
    );
    Ok(Lookup::NeedsCargo {
        version: Some(version),
        diagnostic,
    })
}

fn locked_version(
    package: &str,
    requirement: &str,
    lock: &Path,
) -> Result<Option<Version>, String> {
    let version = VersionReq::parse(requirement)
        .map_err(|error| format!("invalid Cargo version requirement: {error}"))?;
    let source = match fs::read_to_string(lock) {
        Ok(source) => source,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(format!("{}: {error}", lock.display())),
    };
    let metadata: toml::Table =
        toml::from_str(&source).map_err(|error| format!("{}: {error}", lock.display()))?;
    let packages = metadata.get("package").and_then(toml::Value::as_array);
    let entries = packages.map(Vec::as_slice).unwrap_or_default();
    let versions: BTreeSet<_> = entries
        .iter()
        .filter(|entry| {
            entry.get("name").and_then(toml::Value::as_str) == Some(package)
                && entry
                    .get("source")
                    .and_then(toml::Value::as_str)
                    .is_some_and(is_crates_io)
        })
        .filter_map(|entry| Version::parse(entry.get("version")?.as_str()?).ok())
        .filter(|candidate| version.matches(candidate))
        .collect();
    if versions.len() != 1 {
        return Ok(None);
    }
    Ok(versions.into_iter().next())
}

fn is_crates_io(source: &str) -> bool {
    matches!(
        source,
        "registry+https://github.com/rust-lang/crates.io-index"
            | "registry+https://index.crates.io/"
            | "sparse+https://index.crates.io/"
    )
}

fn cached_source(package: &str, version: &Version) -> Result<Option<PathBuf>, String> {
    let home = env::var_os("CARGO_HOME")
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
        .or_else(|| {
            env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" })
                .map(|value| PathBuf::from(value).join(".cargo"))
        });
    let Some(home) = home else {
        return Ok(None);
    };
    let index = home.join("registry").join("src");
    let directories = match fs::read_dir(&index) {
        Ok(directories) => directories,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(format!("{}: {error}", index.display())),
    };
    let target = format!("{package}-{version}");
    let mut sources = BTreeSet::new();
    for directory in directories {
        let directory = directory.map_err(|error| error.to_string())?;
        let name = directory.file_name();
        let Some(name) = name.to_str() else {
            continue;
        };
        if !name.starts_with("index.crates.io-") && !name.starts_with("github.com-") {
            continue;
        }
        let path = directory.path().join(&target);
        if path.join("Cargo.toml").is_file() {
            sources.insert(
                path.canonicalize()
                    .map_err(|error| format!("{}: {error}", path.display()))?,
            );
        }
    }
    if sources.len() > 1 {
        return Err(format!(
            "multiple cached Cargo sources for '{package} {version}'"
        ));
    }
    Ok(sources.into_iter().next())
}
