use std::ffi::CStr;

type Entry<'a> = (&'a CStr, (&'a i16, &'a [u8; 2]));
type Rows<'a> = Vec<Option<Box<[Entry<'a>]>>>;

pub fn echo_nested<'a>(rows: Rows<'a>) -> Rows<'a> {
    rows
}

pub fn mirror_labels<'a>(rows: &[Vec<&'a str>]) -> Vec<Vec<&'a str>> {
    rows.to_vec()
}

pub fn fixed_total(rows: &[&[u8; 2]]) -> i16 {
    rows.iter().map(|row| i16::from(row[0])).sum()
}

pub fn score_fields(rows: &[(&Option<i16>, &[i16])]) -> i16 {
    rows.iter()
        .map(|(head, tail)| head.unwrap_or(0) + tail.iter().copied().sum::<i16>())
        .sum()
}
