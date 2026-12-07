pub fn label(text: Option<Box<str>>) -> Box<str> {
    text.unwrap_or_else(|| "終".into())
}

pub fn reverse(mut data: Box<[u8]>) -> Box<[u8]> {
    data.reverse();
    data
}

pub fn flags(data: Box<[Option<bool>]>) -> Box<[Option<bool>]> {
    data
}

pub fn texts(data: Option<Box<[Option<&str>]>>) -> Option<Box<[Option<&str>]>> {
    data
}
