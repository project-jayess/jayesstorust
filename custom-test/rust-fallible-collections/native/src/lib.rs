use std::borrow::Cow;
use std::collections::{BTreeMap, VecDeque};

type Reading<'a> = Result<(&'a str, i16), String>;
type Score = Result<i16, String>;
type Scores = VecDeque<Score>;

pub fn report(label: &str, fail: bool) -> BTreeMap<String, Option<Reading<'_>>> {
    let reading = if fail { Err("invalid reading".into()) } else { Ok((label, 19)) };
    BTreeMap::from([("reading".into(), Some(reading)), ("empty".into(), None)])
}

pub fn queue(scores: &Scores) -> &Scores {
    scores
}

pub fn fixed(scores: &[Score; 2]) -> &[Score; 2] {
    scores
}

pub fn samples() -> Cow<'static, [Score]> {
    static SCORES: [Score; 2] = [Ok(19), Ok(23)];
    Cow::Borrowed(&SCORES)
}
