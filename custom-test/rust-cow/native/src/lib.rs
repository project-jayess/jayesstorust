use std::borrow::Cow;

type Text<'a> = Cow<'a, str>;
type View<'a, T> = &'a T;
type SharedText<'outer, 'data> = View<'outer, Text<'data>>;

pub fn borrowed_text<'a: 'static>() -> SharedText<'a, 'static> {
    static TEXT: Cow<'static, str> = Cow::Borrowed("京都");
    &TEXT
}

pub fn borrowed_bytes<'a>(value: Option<&'a Cow<'static, [u8]>>) -> Option<&'a Cow<'static, [u8]>> {
    value
}

pub /* crate API */ fn borrow_text<'outer, 'data>(
    value: SharedText<'outer, 'data>, // wrapper and text have separate lifetimes
) -> SharedText<'outer, 'data>
where
    'data: /* outlives */ 'outer,
{
    value
}

pub fn borrowed() -> (Cow<'static, str>, Cow<'static, [u8]>) {
    (Cow::Borrowed("é"), Cow::Borrowed(&[1, 2]))
}

pub fn maybe_text(present: bool) -> Option<Cow<'static, str>> {
    present.then_some(Cow::Borrowed("é"))
}

pub fn labels(input: &[Option<Cow<'_, str>>]) -> Vec<Option<Cow<'static, str>>> {
    input
        .iter()
        .map(|item| item.as_ref().map(|text| Cow::Owned(text.to_string())))
        .collect()
}

pub fn byte_rows() -> &'static [Option<Cow<'static, [u8]>>] {
    static ROWS: [Option<Cow<'static, [u8]>>; 2] = [Some(Cow::Borrowed(&[19])), None];
    &ROWS
}

pub fn extend_rows(input: Box<[Cow<'static, [u8]>]>) -> Vec<Cow<'static, [u8]>> {
    let mut rows = input.into_vec();
    rows[0].to_mut().push(23);
    rows
}

pub fn nested(input: Vec<Vec<Cow<'static, str>>>) -> Vec<Vec<Cow<'static, str>>> {
    input
}

pub fn adjust(values: Cow<'static, [i16]>) -> Cow<'static, [i16]> {
    let mut values = values;
    values.to_mut()[1] += 1;
    values
}

pub fn pairs(values: Option<Cow<'_, [(String, bool)]>>) -> Cow<'static, [(String, bool)]> {
    Cow::Owned(values.map(Cow::into_owned).unwrap_or_default())
}

pub fn borrowed_flags() -> Cow<'static, [bool]> {
    Cow::Borrowed(&[true, false])
}

pub fn append(
    value: (Option<Cow<'_, str>>, std::borrow::Cow<'static, [u8]>),
) -> Result<(Cow<'static, str>, Cow<'static, [u8]>), String> {
    let (text, mut bytes) = value;
    let text = text.ok_or("missing text")?;
    bytes.to_mut().push(42);
    Ok((Cow::Owned(text.into_owned()), bytes))
}
