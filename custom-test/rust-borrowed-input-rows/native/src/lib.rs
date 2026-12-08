use std::ffi::CStr;
use std::sync::Mutex;

mod nested;
pub use self::nested::{echo_nested, fixed_total, mirror_labels, score_fields};

type InputRow<'a> = (&'a str, ([Option<&'a CStr>; 2], &'a [u8; 2]), Mutex<i16>);
type OutputRow<'a> = (&'a str, Option<&'a CStr>, &'a [u8; 2], i16);
type ScoreRow<'a> = (&'a [u8], [&'a i16; 2]);

pub fn echo_rows<'a>(rows: Vec<Option<InputRow<'a>>>) -> Vec<Option<OutputRow<'a>>> {
    rows.into_iter()
        .map(|row| {
            row.map(|(label, ([first, _], bytes), score)| {
                (label, first, bytes, score.into_inner().unwrap())
            })
        })
        .collect()
}

pub fn score_slice<'a>(rows: &[ScoreRow<'a>]) -> i16 {
    rows.iter()
        .map(|(bytes, [left, right])| i16::from(bytes[0]) + *left + *right)
        .sum()
}

pub fn score_boxed<'a>(rows: Option<Box<[ScoreRow<'a>]>>) -> i16 {
    rows.as_deref().map_or(0, score_slice)
}
