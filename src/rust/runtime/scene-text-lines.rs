pub(crate) struct Line<'a> {
    pub(crate) text: &'a str,
    pub(crate) start: usize,
    pub(crate) width: f32,
}

impl Line<'_> {
    pub(crate) fn end(&self) -> usize {
        self.start + self.text.len()
    }
}

pub(crate) fn normalize_newlines(text: &str) -> String {
    text.replace("\r\n", "\n").replace('\r', "\n")
}

pub(crate) fn lines<'a>(
    text: &'a str,
    measure: impl Fn(&str) -> f32,
    limit: f32,
    wrap: bool,
) -> Vec<Line<'a>> {
    let mut lines = Vec::new();
    let mut offset = 0;
    for paragraph in text.split('\n') {
        let push = |lines: &mut Vec<Line<'a>>, start, end, width| {
            lines.push(Line {
                text: &paragraph[start..end],
                start: offset + start,
                width,
            });
        };
        let mut start = 0;
        if wrap {
            let mut in_word = false;
            let mut soft_break = None;
            let clusters = paragraph
                .grapheme_indices(true)
                .chain([(paragraph.len(), "")]);
            for (end, cluster) in clusters {
                if !cluster.chars().all(break_space) {
                    in_word = true;
                    continue;
                }
                if !std::mem::take(&mut in_word) {
                    continue;
                }
                if let Some((ink_end, next_start)) = soft_break {
                    if measure(&paragraph[start..end]) > limit {
                        // Keep the separator in the source range without centering
                        // the preceding text around its trailing advance.
                        push(
                            &mut lines,
                            start,
                            next_start,
                            measure(&paragraph[start..ink_end]),
                        );
                        start = next_start;
                    }
                }
                soft_break = Some((end, end + cluster.len()));
            }
        }
        push(
            &mut lines,
            start,
            paragraph.len(),
            measure(&paragraph[start..]),
        );
        offset += paragraph.len() + 1;
    }
    lines
}

fn break_space(c: char) -> bool {
    c.is_whitespace() && !matches!(c, '\u{00a0}' | '\u{202f}')
}
use unicode_segmentation::UnicodeSegmentation;
