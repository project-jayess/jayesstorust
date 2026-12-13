use std::pin::Pin;

pub fn bump(value: &mut [u8]) -> &mut [u8] {
    value[0] += 1;
    value
}

pub fn resize(value: &mut Vec<u8>) {
    value.push(23);
}

pub fn pinned(value: Option<Pin<&mut [u8; 2]>>) -> Option<&mut [u8; 2]> {
    let array = value?.get_mut();
    array[0] += 1;
    Some(array)
}

pub fn copy_into(target: &mut [u8], source: &[u8]) {
    target[0] = source[0];
}

pub fn owned(value: Pin<Box<[u8]>>) -> Vec<u8> {
    value.as_ref().get_ref().to_vec()
}
