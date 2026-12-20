export const findHttpRoute = `{
  let (method, target) = {
    let request = request.borrow();
    (request.0.clone(), request.1.clone())
  };
  let pathname = target.split_once('?').map_or(target.as_ref(), |(path, _)| path);
  routes.iter().find_map(|route| {
    let route_fields = route.borrow();
    if route_fields.0 != method { return None; }
    let params = crate::match_http_path(&route_fields.1, pathname)?.into_iter()
      .map(|(key, value)| (std::rc::Rc::<str>::from(key), std::rc::Rc::<str>::from(value)))
      .collect::<std::collections::BTreeMap<_, _>>();
    Some((route.clone(), params))
  })
}`;
