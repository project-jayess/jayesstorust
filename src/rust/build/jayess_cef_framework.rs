use std::{fs, io, path::Path};

pub fn validate(root: &Path) -> io::Result<()> {
    for name in [
        "Chromium Embedded Framework",
        "Libraries/libcef_sandbox.dylib",
        "Resources/Info.plist",
    ] {
        if !root.join(name).canonicalize()?.starts_with(root) || !root.join(name).is_file() {
            return Err(io::Error::other(format!(
                "Invalid CEF framework entry {name}"
            )));
        }
    }
    Ok(())
}

pub fn copy(source: &Path, destination: &Path) -> io::Result<()> {
    copy_tree(source, source, destination)
}

fn copy_tree(root: &Path, source: &Path, destination: &Path) -> io::Result<()> {
    fs::create_dir(destination)?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let from = entry.path();
        let to = destination.join(entry.file_name());
        let kind = entry.file_type()?;
        if kind.is_symlink() {
            let link = fs::read_link(&from)?;
            validate_link(root, source, &from, &link)?;
            copy_link(&link, &to)?;
        } else if kind.is_dir() {
            copy_tree(root, &from, &to)?;
        } else if kind.is_file() {
            fs::copy(from, to)?;
        } else {
            return Err(io::Error::other(format!(
                "Unsupported CEF framework entry: {}",
                from.display()
            )));
        }
    }
    Ok(())
}

fn validate_link(root: &Path, parent: &Path, source: &Path, link: &Path) -> io::Result<()> {
    let error = || {
        io::Error::other(format!(
            "CEF framework link leaves its directory: {}",
            source.display()
        ))
    };
    if link.is_absolute() {
        return Err(error());
    }
    let mut target = parent.to_path_buf();
    for component in link.components() {
        target = target.join(component.as_os_str()).canonicalize()?;
        if !target.starts_with(root) {
            return Err(error());
        }
    }
    Ok(())
}

#[cfg(unix)]
fn copy_link(link: &Path, destination: &Path) -> io::Result<()> {
    std::os::unix::fs::symlink(link, destination)
}

#[cfg(not(unix))]
fn copy_link(_: &Path, _: &Path) -> io::Result<()> {
    Err(io::Error::other(
        "This host cannot copy macOS framework links",
    ))
}
