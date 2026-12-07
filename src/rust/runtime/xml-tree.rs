use roxmltree::{Document, ParsingOptions};
use std::collections::{BTreeMap, HashMap};

#[derive(Clone)]
pub(crate) struct Element {
    pub(crate) name: String,
    pub(crate) parent: Option<usize>,
    pub(crate) attributes: BTreeMap<String, String>,
    pub(crate) text: String,
}

pub(crate) fn parse_elements(source: &str) -> Result<Vec<Element>, String> {
    let options = ParsingOptions {
        allow_dtd: false,
        ..ParsingOptions::default()
    };
    let tree = Document::parse_with_options(source, options).map_err(|error| error.to_string())?;
    let mut ids = HashMap::new();
    let mut elements = Vec::new();
    for node in tree.descendants().filter(|node| node.is_element()) {
        let parent = node
            .parent()
            .and_then(|parent| ids.get(&parent.id()).copied());
        let tag = node.tag_name();
        if tag.namespace().is_some() || node.attributes().any(|attr| attr.namespace().is_some()) {
            return Err("namespaced elements and attributes are unsupported".into());
        }
        ids.insert(node.id(), elements.len());
        elements.push(Element {
            name: tag.name().into(),
            parent,
            attributes: node
                .attributes()
                .map(|attr| (attr.name().into(), attr.value().into()))
                .collect(),
            text: node
                .children()
                .filter(|child| child.is_text())
                .filter_map(|child| child.text())
                .collect(),
        });
    }
    Ok(elements)
}
