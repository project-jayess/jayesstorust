use syn::{Ident, ItemUse, UseTree, Visibility};

pub(crate) struct Import {
    pub(crate) name: Option<String>,
    pub(crate) path: Vec<String>,
    pub(crate) public: bool,
    pub(crate) conditional: bool,
}

pub(crate) fn identifier(name: &Ident) -> String {
    let raw = name.to_string();
    raw.strip_prefix("r#").unwrap_or(&raw).to_owned()
}

pub(crate) fn add_imports(item: &ItemUse, imports: &mut Vec<Import>) {
    if item.leading_colon.is_some() {
        return;
    }
    let start = imports.len();
    flatten(&item.tree, &mut Vec::new(), imports);
    for import in &mut imports[start..] {
        import.public = matches!(item.vis, Visibility::Public(_));
        import.conditional = crate::signature::conditional(&item.attrs);
    }
}

fn flatten(tree: &UseTree, path: &mut Vec<String>, imports: &mut Vec<Import>) {
    let (name, leaf) = match tree {
        UseTree::Path(branch) => {
            path.push(identifier(&branch.ident));
            flatten(&branch.tree, path, imports);
            path.pop();
            return;
        }
        UseTree::Group(group) => {
            for item in &group.items {
                flatten(item, path, imports);
            }
            return;
        }
        UseTree::Name(leaf) if leaf.ident == "self" => (path.last().cloned(), None),
        UseTree::Name(leaf) => {
            let ident = identifier(&leaf.ident);
            (Some(ident.clone()), Some(ident))
        }
        UseTree::Rename(leaf) => {
            let ident = (leaf.ident != "self").then(|| identifier(&leaf.ident));
            (Some(identifier(&leaf.rename)), ident)
        }
        UseTree::Glob(_) => (None, None),
    };
    let mut target = path.clone();
    if let Some(leaf) = leaf {
        target.push(leaf);
    }
    if !target.is_empty() {
        imports.push(Import {
            name,
            path: target,
            public: false,
            conditional: false,
        });
    }
}

pub(crate) fn scoped_path(scope: &[String], path: &[String]) -> Option<Vec<String>> {
    let first = path.first()?.as_str();
    if first == "crate" {
        return Some(path[1..].to_vec());
    }
    let parents = path
        .iter()
        .take_while(|part| part.as_str() == "super")
        .count();
    let end = scope.len().checked_sub(parents)?;
    let start = if first == "self" { 1 } else { parents };
    let mut result = scope[..end].to_vec();
    result.extend_from_slice(&path[start..]);
    Some(result)
}
