export function runtime_native_iterator() {
  return `
pub fn native_iterator<I, Convert>(items: I, convert: Convert) -> V
where
    I: Iterator + 'static,
    Convert: Fn(&I::Item) -> V + 'static,
{
    generator(vec![], false, move |port| async move {
        for item in items { yield_item(&port, convert(&item), false).await; }
        V::Null
    })
}
`;
}
