use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
    sync::atomic::{AtomicU64, Ordering},
};

static NEXT_ID: AtomicU64 = AtomicU64::new(0);

pub(crate) struct MetadataProject(PathBuf);

impl MetadataProject {
    pub(crate) fn create(requested: &Path) -> Result<Self, String> {
        match fs::symlink_metadata(requested) {
            Ok(metadata) if !metadata.is_dir() || metadata.file_type().is_symlink() => {
                return Err("Compiler output must be a real directory".into());
            }
            Ok(_) => {}
            Err(error) if error.kind() == io::ErrorKind::NotFound => {
                fs::create_dir_all(requested).map_err(|error| path_error(requested, error))?;
            }
            Err(error) => return Err(path_error(requested, error)),
        }
        let root = requested
            .canonicalize()
            .map_err(|error| path_error(requested, error))?;
        let mut entries = fs::read_dir(&root).map_err(|error| path_error(&root, error))?;
        if entries
            .next()
            .transpose()
            .map_err(|error| path_error(&root, error))?
            .is_some()
        {
            return Err("Compiler output directory must be empty".into());
        }
        loop {
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
            let path = root.join(format!(".cargo-source-{}-{id}", std::process::id()));
            match fs::create_dir(&path) {
                Ok(()) => return Ok(Self(path)),
                Err(error) if error.kind() == io::ErrorKind::AlreadyExists => continue,
                Err(error) => return Err(path_error(&path, error)),
            }
        }
    }

    pub(crate) fn manifest(&self) -> PathBuf {
        self.0.join("Cargo.toml")
    }

    pub(crate) fn write(&self, name: &str, text: &str) -> Result<(), String> {
        let path = self.0.join(name);
        fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&path)
            .and_then(|mut file| file.write_all(text.as_bytes()))
            .map_err(|error| path_error(&path, error))
    }

    pub(crate) fn clean(&self) -> Result<(), String> {
        for name in ["Cargo.toml", "Cargo.lock", "lib.rs"] {
            let path = self.0.join(name);
            match fs::remove_file(&path) {
                Ok(()) => {}
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                Err(error) => return Err(path_error(&path, error)),
            }
        }
        match fs::remove_dir(&self.0) {
            Ok(()) => Ok(()),
            Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(error) => Err(path_error(&self.0, error)),
        }
    }
}

impl Drop for MetadataProject {
    fn drop(&mut self) {
        let _ = self.clean();
    }
}

fn path_error(path: &Path, error: io::Error) -> String {
    format!("{}: {error}", path.display())
}
