use crate::{
    signature::conditional,
    use_tree::{add_imports, identifier, Import},
};
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    rc::Rc,
};
use syn::{Expr, Item, ItemFn, ItemMod, Lit, Meta};

pub(crate) struct Module {
    path: PathBuf,
    directory: PathBuf,
    pub(crate) functions: BTreeMap<String, Vec<ItemFn>>,
    pub(crate) modules: BTreeMap<String, Vec<ItemMod>>,
    pub(crate) imports: Vec<Import>,
}

impl Module {
    fn new(path: PathBuf, directory: PathBuf, items: Vec<Item>) -> Self {
        let mut module = Self {
            path,
            directory,
            functions: BTreeMap::new(),
            modules: BTreeMap::new(),
            imports: Vec::new(),
        };
        for item in items {
            match item {
                Item::Fn(function) => module
                    .functions
                    .entry(identifier(&function.sig.ident))
                    .or_default()
                    .push(function),
                Item::Mod(child) => module
                    .modules
                    .entry(identifier(&child.ident))
                    .or_default()
                    .push(child),
                Item::Use(import) => add_imports(&import, &mut module.imports),
                _ => {}
            }
        }
        module
    }
}

pub(crate) struct CrateModules {
    root: PathBuf,
    cache: BTreeMap<Vec<String>, Rc<Module>>,
}

fn rust_items(filename: &Path) -> Result<Vec<Item>, String> {
    let source =
        fs::read_to_string(filename).map_err(|error| format!("{}: {error}", filename.display()))?;
    syn::parse_file(&source)
        .map(|file| file.items)
        .map_err(|error| format!("{}: {error}", filename.display()))
}

fn path_in(root: &Path, filename: &Path) -> Result<PathBuf, String> {
    let resolved = filename
        .canonicalize()
        .map_err(|error| format!("{}: {error}", filename.display()))?;
    if !resolved.starts_with(root) || !resolved.is_file() {
        return Err(format!(
            "Rust module source is outside the crate or is not a file: {}",
            filename.display()
        ));
    }
    Ok(resolved)
}

fn module_path(module: &ItemMod) -> Option<PathBuf> {
    for attribute in &module.attrs {
        if attribute.path().is_ident("path") {
            if let Meta::NameValue(value) = &attribute.meta {
                if let Expr::Lit(literal) = &value.value {
                    if let Lit::Str(path) = &literal.lit {
                        return Some(PathBuf::from(path.value()));
                    }
                }
            }
        }
    }
    None
}

impl CrateModules {
    pub(crate) fn open(directory: &str) -> Result<Self, String> {
        let root = Path::new(directory)
            .canonicalize()
            .map_err(|error| format!("{directory}: {error}"))?;
        let manifest = path_in(&root, &root.join("Cargo.toml"))?;
        let source = fs::read_to_string(&manifest)
            .map_err(|error| format!("{}: {error}", manifest.display()))?;
        let cargo: toml::Table =
            toml::from_str(&source).map_err(|error| format!("{}: {error}", manifest.display()))?;
        let library = cargo
            .get("lib")
            .and_then(|item| item.get("path"))
            .and_then(toml::Value::as_str)
            .unwrap_or("src/lib.rs");
        let filename = path_in(&root, &root.join(library))?;
        let source_dir = filename.parent().unwrap_or(&root).to_path_buf();
        let module = Module::new(filename.clone(), source_dir, rust_items(&filename)?);
        Ok(Self {
            root,
            cache: BTreeMap::from([(Vec::new(), Rc::new(module))]),
        })
    }

    pub(crate) fn module(&mut self, path: &[String]) -> Result<Rc<Module>, String> {
        if let Some(cached) = self.cache.get(path) {
            return Ok(cached.clone());
        }
        let (name, parent_path) = path.split_last().ok_or("Missing Rust crate root")?;
        let parent = self.module(parent_path)?;
        let declarations = parent
            .modules
            .get(name)
            .map(Vec::as_slice)
            .unwrap_or_default();
        let [child] = declarations else {
            return Err(format!("ambiguous or missing Rust module '{name}'"));
        };
        if conditional(&child.attrs) {
            return Err(format!(
                "conditional Rust module '{name}' requires an explicit signature"
            ));
        }
        let module = if let Some((_, body)) = &child.content {
            let directory = module_path(child).map_or_else(
                || parent.directory.join(name),
                |path| parent.directory.join(path),
            );
            Module::new(parent.path.clone(), directory, body.clone())
        } else {
            let directory = parent.directory.join(name);
            let (filename, directory) = if let Some(redirect) = module_path(child) {
                if redirect.is_absolute() {
                    return Err("absolute Rust module paths require an explicit signature".into());
                }
                let filename = parent.directory.join(redirect);
                let directory = filename.parent().unwrap_or(&parent.directory).to_path_buf();
                (filename, directory)
            } else {
                let flat = parent.directory.join(format!("{name}.rs"));
                let nested = directory.join("mod.rs");
                match (flat.is_file(), nested.is_file()) {
                    (true, false) => (flat, directory),
                    (false, true) => (nested, directory),
                    _ => {
                        return Err(format!(
                            "ambiguous or missing source file for Rust module '{name}'"
                        ))
                    }
                }
            };
            let filename = path_in(&self.root, &filename)?;
            if (0..=parent_path.len()).any(|length| {
                self.cache
                    .get(&parent_path[..length])
                    .is_some_and(|ancestor| ancestor.path == filename)
            }) {
                return Err(format!("cyclic source file for Rust module '{name}'"));
            }
            Module::new(filename.clone(), directory, rust_items(&filename)?)
        };
        let module = Rc::new(module);
        self.cache.insert(path.to_vec(), module.clone());
        Ok(module)
    }
}
