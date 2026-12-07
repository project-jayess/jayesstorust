pub fn exact(pair: (i64, u64)) -> (i64, u64) {
    pair
}

pub fn index(value: Option<usize>, offset: isize) -> Option<isize> {
    value.map(|index| index as isize + offset)
}

pub fn too_large() -> Option<u64> {
    Some(u64::MAX)
}

pub fn too_negative() -> i64 {
    i64::MIN
}
