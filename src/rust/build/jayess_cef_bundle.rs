mod jayess_cef_framework;
mod jayess_cef_plist;

use std::{
    env, fs, io,
    path::{Path, PathBuf},
};

const HELPERS: &[(&str, &str)] = &[
    ("Helper", "helper"),
    ("Helper (Alerts)", "helper.alerts"),
    ("Helper (GPU)", "helper.gpu"),
    ("Helper (Plugin)", "helper.plugin"),
    ("Helper (Renderer)", "helper.renderer"),
];
const FRAMEWORK: &str = "Chromium Embedded Framework.framework";

fn main() -> io::Result<()> {
    let arguments: Vec<_> = env::args_os().skip(1).collect();
    let [root, binary, build_output, label, version] = arguments.as_slice() else {
        return Err(io::Error::other(
            "Expected project, binary, build output, name and version",
        ));
    };
    package(
        Path::new(root),
        Path::new(binary),
        Path::new(build_output),
        &label.to_string_lossy(),
        &version.to_string_lossy(),
    )
}

fn package(
    root: &Path,
    binary: &Path,
    build_output: &Path,
    label: &str,
    version: &str,
) -> io::Result<()> {
    let root = root.canonicalize()?;
    let binary = inside(&root, binary)?;
    let build_output = inside(&root, build_output)?;
    let framework_file = inside(&root, &build_output.join("jayess_cef_framework.txt"))?;
    let framework = PathBuf::from(fs::read_to_string(framework_file)?);
    if !framework.is_absolute() || framework.file_name().is_none_or(|name| name != FRAMEWORK) {
        return Err(io::Error::other(
            "Invalid CEF framework location from Cargo",
        ));
    }
    let framework = framework.canonicalize()?;
    jayess_cef_framework::validate(&framework)?;
    let icon = build_output.join("jayess_app_icon.icns");
    let icon = icon
        .try_exists()?
        .then(|| inside(&root, &icon))
        .transpose()?;
    if !version
        .bytes()
        .all(|byte| byte.is_ascii_alphanumeric() || b".+-".contains(&byte))
    {
        return Err(io::Error::other("Invalid version for the CEF bundle name"));
    }
    let filename = binary
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| io::Error::other("Invalid CEF binary name"))?;
    let name = if version.is_empty() {
        filename.to_owned()
    } else {
        format!("{filename}-{version}")
    };
    let label = if label.trim().is_empty() {
        filename
    } else {
        label.trim()
    };
    let bundle = root.join(format!("{name}.app"));
    fs::create_dir(&bundle)?;
    if let Err(error) = assemble(&bundle, &name, label, &binary, &framework, icon.as_deref()) {
        fs::remove_dir_all(&bundle)?;
        return Err(error);
    }
    Ok(())
}

fn inside(root: &Path, path: &Path) -> io::Result<PathBuf> {
    let path = path.canonicalize()?;
    if path == root || !path.starts_with(root) {
        return Err(io::Error::other(
            "CEF build input is outside the generated project",
        ));
    }
    Ok(path)
}

fn assemble(
    bundle: &Path,
    name: &str,
    label: &str,
    binary: &Path,
    framework: &Path,
    icon: Option<&Path>,
) -> io::Result<()> {
    let identifier = jayess_cef_plist::identifier(label);
    let contents = app(
        bundle,
        name,
        label,
        &identifier,
        binary,
        false,
        icon.is_some(),
    )?;
    if let Some(icon) = icon {
        let resources = contents.join("Resources");
        fs::create_dir(&resources)?;
        fs::copy(icon, resources.join("AppIcon.icns"))?;
    }
    let frameworks = contents.join("Frameworks");
    fs::create_dir(&frameworks)?;
    jayess_cef_framework::copy(framework, &frameworks.join(FRAMEWORK))?;
    for &(role, suffix) in HELPERS {
        let helper = format!("{name} {role}");
        app(
            &frameworks.join(format!("{helper}.app")),
            &helper,
            &helper,
            &format!("{identifier}.{suffix}"),
            binary,
            true,
            false,
        )?;
    }
    Ok(())
}

fn app(
    bundle: &Path,
    name: &str,
    label: &str,
    identifier: &str,
    binary: &Path,
    helper: bool,
    icon: bool,
) -> io::Result<PathBuf> {
    let contents = bundle.join("Contents");
    let executables = contents.join("MacOS");
    fs::create_dir_all(&executables)?;
    fs::copy(binary, executables.join(name))?;
    let plist = jayess_cef_plist::app(name, label, identifier, helper, icon);
    fs::write(contents.join("Info.plist"), plist)?;
    Ok(contents)
}
