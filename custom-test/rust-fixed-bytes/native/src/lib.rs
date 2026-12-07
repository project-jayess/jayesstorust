pub fn echo(data: &[u8; 3], other: Vec<u8>) -> &[u8; 3] {
    assert_eq!(other.as_slice(), data);
    data
}

pub fn reverse(data: Option<[u8; 3]>) -> Option<[u8; 3]> {
    data.map(|[a, b, c]| [c, b, a])
}

pub fn empty() -> &'static [u8; 0] {
    &[]
}
