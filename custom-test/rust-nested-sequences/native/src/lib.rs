pub fn adjust(mut input: Vec<Vec<i16>>) -> Vec<Vec<i16>> {
    for value in input.iter_mut().flatten() {
        *value += 1;
    }
    input
}

pub fn borrowed(input: &[Vec<i16>]) -> &[Vec<i16>] {
    input
}

pub fn mirror(input: Box<[Option<Vec<String>>]>) -> Box<[Option<Vec<String>>]> {
    input
}
