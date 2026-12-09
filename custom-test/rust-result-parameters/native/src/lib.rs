use std::result::Result as Outcome;

pub type Reading = Outcome<i16, String>;

pub fn score(reading: Reading) -> i16 {
    match reading {
        Ok(value) => value,
        Err(message) => message.len() as i16,
    }
}

pub fn sum(readings: Vec<Reading>) -> i16 {
    readings.into_iter().map(score).sum()
}

pub fn label<'a>(reading: &Outcome<&'a str, i16>) -> &'a str {
    match reading {
        Ok(text) => text,
        Err(_) => "",
    }
}

pub fn state(reading: Option<Result<(), bool>>) -> i16 {
    match reading {
        None => 0,
        Some(Ok(())) => 1,
        Some(Err(true)) => 2,
        Some(Err(false)) => 3,
    }
}

pub fn fail() -> Result<i16, String> {
    Err("measurement unavailable".into())
}
