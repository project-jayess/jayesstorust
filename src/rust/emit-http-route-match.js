export const findHttpRoute = `{
  let (method, target) = {
    let request = request.borrow();
    (request.0.clone(), request.1.clone())
  };
  let pathname = target.split_once('?').map_or(target.as_ref(), |(path, _)| path);
  routes.iter().find_map(|route| {
    let route_fields = route.borrow();
    if route_fields.0 != method { return None; }
    let mut pattern = route_fields.1.split('/');
    let mut path = pathname.split('/');
    let mut params = std::collections::BTreeMap::new();
    loop {
      match (pattern.next(), path.next()) {
        (None, None) => return Some((route.clone(), params)),
        (Some(expected), Some(actual)) => {
          if let Some(key) = expected.strip_prefix(':') {
            if actual.is_empty() { return None; }
            params.insert(std::rc::Rc::<str>::from(key), std::rc::Rc::<str>::from(actual));
          } else if expected != actual { return None; }
        }
        _ => return None,
      }
    }
  })
}`;
