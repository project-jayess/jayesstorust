export const xmlDataParse = `
  fn convert(node: roxmltree::Node<'_, '_>, depth: usize) -> Result<crate::JsonValue, &'static str> {
    if depth > 128 { return Err("element nesting exceeds 128 levels"); }
    if node.is_text() {
      return Ok(Rc::new(Json::Object(BTreeMap::from([
        ("text".into(), text(node.text().unwrap_or_default())),
      ]))));
    }
    let tag = node.tag_name();
    if tag.namespace().is_some() || node.attributes().any(|attr| attr.namespace().is_some()) {
      return Err("namespaces are unsupported");
    }
    if !valid_name(tag.name()) || node.attributes().any(|attr| !valid_name(attr.name())) {
      return Err("unsupported element or attribute name");
    }
    let attributes = node.attributes().map(|attr| (attr.name().to_owned(), text(attr.value()))).collect();
    let children = node.children().filter(|child| child.is_text() || child.is_element())
      .map(|child| convert(child, depth + 1)).collect::<Result<_, _>>()?;
    Ok(Rc::new(Json::Object(BTreeMap::from([
      ("name".into(), text(tag.name())),
      ("attributes".into(), Rc::new(Json::Object(attributes))),
      ("children".into(), Rc::new(Json::Array(children))),
    ]))))
  }

  fn text(value: &str) -> crate::JsonValue { Rc::new(Json::Text(value.into())) }
`;
