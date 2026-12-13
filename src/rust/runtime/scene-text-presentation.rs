use unicode_segmentation::UnicodeSegmentation;

const MASK: char = '•';

#[derive(PartialEq)]
pub(crate) struct Presentation {
    pub(crate) text: String,
    source_boundaries: Vec<usize>,
}

impl Presentation {
    pub(crate) fn new(value: &str, masked: bool, placeholder: &str) -> Option<Self> {
        if value.is_empty() && !placeholder.is_empty() {
            return Some(Self {
                text: placeholder.to_owned(),
                source_boundaries: vec![0],
            });
        }
        if !masked {
            return None;
        }
        let mut source_boundaries: Vec<_> = value
            .grapheme_indices(true)
            .map(|(index, _)| index)
            .collect();
        let text = MASK.to_string().repeat(source_boundaries.len());
        source_boundaries.push(value.len());
        Some(Self {
            text,
            source_boundaries,
        })
    }

    pub(crate) fn display_offset(&self, source: usize) -> usize {
        self.source_boundaries
            .partition_point(|offset| *offset < source)
            .min(self.source_boundaries.len() - 1)
            * MASK.len_utf8()
    }

    pub(crate) fn source_offset(&self, display: usize) -> usize {
        self.source_boundaries[(display / MASK.len_utf8()).min(self.source_boundaries.len() - 1)]
    }
}
