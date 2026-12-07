pub fn reverse(mut values: Vec<i16>) -> Vec<i16> {
    values.reverse();
    values
}

pub fn borrowed(values: &[Option<u32>]) -> &[Option<u32>] {
    values
}

pub fn boxed(values: Option<Box<[i64]>>) -> Option<Box<[i64]>> {
    values
}

pub fn invalid() -> &'static [Option<u64>] {
    &[None, Some(u64::MAX)]
}
