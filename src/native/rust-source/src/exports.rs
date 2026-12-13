use crate::{module_files::CrateModules, signature::signature, use_tree::scoped_path};
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet, VecDeque};
use syn::Visibility;

type Resolution = Option<(Vec<String>, Value)>;

pub(crate) fn resolve_exports(
    mut modules: CrateModules,
) -> Result<BTreeMap<String, Value>, String> {
    let mut names = BTreeSet::new();
    public_names(&mut modules, &[], &mut BTreeSet::new(), &mut names)?;
    let mut exports = BTreeMap::new();
    for name in names {
        match resolve(&mut modules, &[], &name, &mut BTreeSet::new()) {
            Ok(Some((_, found))) => {
                exports.insert(name, found);
            }
            Ok(None) => {}
            Err(error) => {
                exports.insert(name, json!({ "error": error }));
            }
        }
    }
    Ok(exports)
}

fn route_modules(
    modules: &mut CrateModules,
    path: Vec<String>,
) -> Result<Option<Vec<String>>, String> {
    let mut scope = Vec::new();
    let mut pending = VecDeque::from(path);
    let mut aliases = BTreeSet::new();
    while let Some(part) = pending.pop_front() {
        let module = modules.module(&scope)?;
        if module.modules.contains_key(&part) {
            scope.push(part);
            continue;
        }
        let mut imports = module
            .imports
            .iter()
            .filter(|item| item.name.as_deref() == Some(part.as_str()));
        let Some(import) = imports.next() else {
            return Ok(None);
        };
        if import.conditional || imports.next().is_some() {
            return Err(format!("conditional or ambiguous Rust alias '{part}'"));
        }
        let Some(target) = scoped_path(&scope, &import.path) else {
            return Ok(None);
        };
        if !aliases.insert((scope, part)) {
            return Err("cyclic Rust module alias".into());
        }
        pending = target.into_iter().chain(pending).collect();
        scope = Vec::new();
    }
    Ok(Some(scope))
}

fn public_names(
    modules: &mut CrateModules,
    path: &[String],
    visited: &mut BTreeSet<Vec<String>>,
    names: &mut BTreeSet<String>,
) -> Result<(), String> {
    if !visited.insert(path.to_vec()) {
        return Ok(());
    }
    let module = modules.module(path)?;
    for (name, functions) in &module.functions {
        if functions
            .iter()
            .any(|fn_| matches!(fn_.vis, Visibility::Public(_)))
        {
            names.insert(name.clone());
        }
    }
    for import in module.imports.iter().filter(|item| item.public) {
        if let Some(name) = &import.name {
            names.insert(name.clone());
        } else if !import.conditional {
            if let Some(target) = scoped_path(path, &import.path) {
                if let Ok(Some(scope)) = route_modules(modules, target) {
                    let _ = public_names(modules, &scope, visited, names);
                }
            }
        }
    }
    Ok(())
}

fn resolve(
    modules: &mut CrateModules,
    path: &[String],
    name: &str,
    active: &mut BTreeSet<(Vec<String>, String)>,
) -> Result<Resolution, String> {
    let key = (path.to_vec(), name.to_owned());
    if !active.insert(key.clone()) {
        return Ok(None);
    }
    let result = resolve_member(modules, path, name, active);
    active.remove(&key);
    result
}

fn resolve_member(
    modules: &mut CrateModules,
    path: &[String],
    name: &str,
    active: &mut BTreeSet<(Vec<String>, String)>,
) -> Result<Resolution, String> {
    let module = modules.module(path)?;
    if let Some(functions) = module.functions.get(name) {
        let [function] = functions.as_slice() else {
            return Err(format!("ambiguous Rust function '{name}'"));
        };
        if !matches!(function.vis, Visibility::Public(_)) {
            return Ok(None);
        }
        let mut identity = path.to_vec();
        identity.push(name.to_owned());
        return signature(function).map(|value| Some((identity, value)));
    }
    let mut named = module
        .imports
        .iter()
        .filter(|item| item.name.as_deref() == Some(name));
    if let Some(item) = named.next() {
        if !item.public {
            return Ok(None);
        }
        if item.conditional || named.next().is_some() {
            return Err(format!("conditional or ambiguous Rust re-export '{name}'"));
        }
        if let Some(target) = scoped_path(path, &item.path) {
            if let Some((leaf, parent)) = target.split_last() {
                if let Some(scope) = route_modules(modules, parent.to_vec())? {
                    return resolve(modules, &scope, leaf, active);
                }
            }
        }
        return Ok(None);
    }
    let mut found = None;
    for glob in module
        .imports
        .iter()
        .filter(|item| item.public && !item.conditional && item.name.is_none())
    {
        if let Some(target) = scoped_path(path, &glob.path) {
            if let Ok(Some(scope)) = route_modules(modules, target) {
                if let Some((identity, value)) = resolve(modules, &scope, name, active)? {
                    if found
                        .as_ref()
                        .is_some_and(|(previous, _)| *previous != identity)
                    {
                        return Err(format!("ambiguous Rust glob re-export '{name}'"));
                    }
                    found = Some((identity, value));
                }
            }
        }
    }
    Ok(found)
}
