use std::pin::Pin;

pub fn tail(input: Pin<&[i16]>) -> Pin<&[i16]> {
    Pin::new(&input.get_ref()[1..])
}

pub fn fixed(input: &[i16; 2]) -> &[i16; 2] {
    input
}

pub fn labels(input: &Vec<String>) -> &[String] {
    input.as_slice()
}

pub fn rows(input: Vec<Option<Pin<&[i16]>>>) -> Vec<Pin<&[i16]>> {
    input.into_iter().flatten().collect()
}

pub fn nested_fixed(input: &[[i16; 2]]) -> &[[i16; 2]] {
    input
}

pub fn needs_static(input: &'static [i16]) -> i16 {
    input.iter().sum()
}
