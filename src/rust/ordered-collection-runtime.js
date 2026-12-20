export const orderedCollectionRuntime = `
fn ordered_set_pair<T>(entries: &mut Vec<(T, T)>, key: T, value: T, equals: impl Fn(&T, &T) -> bool) {
    if let Some((_, previous)) = entries.iter_mut().find(|(current, _)| equals(current, &key)) {
        *previous = value;
    } else {
        entries.push((key, value));
    }
}

fn ordered_add_value<T>(entries: &mut Vec<T>, value: T, equals: impl Fn(&T, &T) -> bool) {
    if !entries.iter().any(|current| equals(current, &value)) { entries.push(value); }
}
`;
