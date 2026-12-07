use std::borrow::Cow;

pub(crate) struct Line<'a> {
    pub(crate) text: Cow<'a, str>,
    pub(crate) width: f32,
}

pub(crate) fn lines(
    text: &str,
    measure: impl Fn(&str) -> f32,
    limit: f32,
    wrap: bool,
) -> Vec<Line<'_>> {
    if !wrap {
        return text
            .lines()
            .map(|text| Line {
                text: Cow::Borrowed(text),
                width: measure(text),
            })
            .collect();
    }
    let space = measure(" ");
    let mut lines = Vec::new();
    for paragraph in text.lines() {
        let mut line = String::new();
        let mut width = 0.0;
        for word in paragraph.split_whitespace() {
            let word_width = measure(word);
            if !line.is_empty() && width + space + word_width > limit {
                lines.push(Line {
                    text: Cow::Owned(std::mem::take(&mut line)),
                    width,
                });
                width = 0.0;
            }
            if !line.is_empty() {
                line.push(' ');
                width += space;
            }
            line.push_str(word);
            width += word_width;
        }
        lines.push(Line {
            text: Cow::Owned(line),
            width,
        });
    }
    lines
}
