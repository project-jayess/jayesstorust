pub fn adjust(mut items: Vec<(String, i16)>) -> Vec<(String, i16)> {
    for (label, number) in &mut items {
        label.push('!');
        *number += 1;
    }
    items
}

pub fn borrow(items: &[(String, i16)]) -> &[(String, i16)] {
    items
}

pub fn mirror(items: Box<[Option<[i16; 2]>]>) -> Box<[Option<[i16; 2]>]> {
    items
}

pub fn byte_rows(items: &[Option<[u8; 2]>]) -> &[Option<[u8; 2]>] {
    items
}
