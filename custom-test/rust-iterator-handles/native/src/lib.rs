mod ranges;
pub use self::ranges::{bounded, characters, exclusive, wide};

pub fn values() -> Box<dyn std::iter::ExactSizeIterator<Item = Option<i32>> + Send + Sync> {
    Box::new([Some(19), None, Some(23)].into_iter())
}

pub fn lazy() -> impl core::iter::Iterator<Item = String> + Send + 'static {
    std::iter::once(String::from("é"))
        .chain(std::iter::from_fn(|| panic!("iterator was pulled past the first item")))
}

pub fn concrete_rows() -> std::vec::IntoIter<(String, i16)> {
    vec![("é".into(), 19), ("終".into(), 23)].into_iter()
}

pub fn concrete_array() -> core::array::IntoIter<Option<i16>, 0b11> {
    [Some(19), None, Some(23)].into_iter()
}

pub fn indexed() -> std::iter::Enumerate<
    std::iter::Zip<core::array::IntoIter<&'static str, 2>, std::vec::IntoIter<i16>>,
> {
    ["é", "終"].into_iter().zip(vec![19, 23]).enumerate()
}

pub fn static_scores() -> std::iter::Rev<std::iter::Copied<std::slice::Iter<'static, i16>>> {
    static SCORES: [i16; 2] = [23, 19];
    SCORES.iter().copied().rev()
}

pub fn static_lines() -> core::str::Lines<'static> {
    "é\n終".lines()
}

pub fn map_entries() -> std::collections::btree_map::IntoIter<String, Option<i16>> {
    std::collections::BTreeMap::from([
        ("a".into(), Some(19)),
        ("é".into(), None),
        ("終".into(), Some(23)),
    ]).into_iter()
}

pub fn deque_items() -> std::iter::Take<std::collections::vec_deque::IntoIter<i16>> {
    std::collections::VecDeque::from([19, 23, 99]).into_iter().take(2)
}
