pub fn borrowed_rows<'a>(
    label: &'a str,
    score: &'a i16,
    bytes: &'a [u8],
) -> Vec<Option<(&'a str, (&'a i16, &'a [u8]))>> {
    vec![None, Some((label, (score, bytes)))]
}

type FixedRow = (Option<&'static str>, [i16; 2], &'static Box<i16>);

pub fn fixed_rows() -> &'static [FixedRow] {
    use std::sync::OnceLock;
    static SCORE: OnceLock<Box<i16>> = OnceLock::new();
    static ROWS: OnceLock<[FixedRow; 2]> = OnceLock::new();
    let score = SCORE.get_or_init(|| Box::new(23));
    ROWS.get_or_init(|| [(Some("静的"), [10, 9], score), (None, [0, 0], score)])
}

pub fn checked_rows(fail: bool) -> Box<[Result<(&'static str, i16), &'static str>]> {
    let second = if fail {
        Err("invalid row")
    } else {
        Ok(("second", 23))
    };
    vec![Ok(("first", 19)), second].into_boxed_slice()
}

pub fn take_rows(rows: Vec<(&'static str, i16)>) -> usize {
    rows.len()
}
