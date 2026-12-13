use std::pin::Pin;

pub fn adjust(rows: Vec<Option<Pin<&mut [u8; 2]>>>) -> Vec<Option<&mut [u8; 2]>> {
    rows.into_iter()
        .map(|row| {
            row.map(|row| {
                let row = row.get_mut();
                row[0] += 1;
                row
            })
        })
        .collect()
}

pub fn add_fixed(rows: [&mut [u8]; 2], step: u8) {
    for row in rows {
        row[0] += step;
    }
}

pub fn add_owned(mut rows: Box<[&mut [u8]]>) {
    for row in rows.iter_mut() {
        row[0] += 1;
    }
}

pub fn total(groups: &[&[&[u8]; 2]]) -> u8 {
    groups.iter().map(|group| group[0][0] + group[1][0]).sum()
}

pub fn exclusive(rows: &[&mut [u8]; 2]) -> u8 {
    rows[0][0] + rows[1][0]
}
