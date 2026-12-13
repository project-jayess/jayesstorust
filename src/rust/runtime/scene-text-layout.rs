use crate::jayess_scene_text_font::SceneFont;
use crate::jayess_scene_text_lines::{lines, Line};
use crate::jayess_scene_text_presentation::Presentation;
use skia_safe::{Point, Rect};
use std::ops::Range;
use unicode_segmentation::UnicodeSegmentation;

#[derive(Clone, Copy, Default, PartialEq, Eq)]
pub(crate) struct Caret {
    pub(crate) offset: usize,
    upstream: bool,
}

impl Caret {
    pub(crate) fn new(offset: usize) -> Self {
        Self {
            offset,
            upstream: false,
        }
    }
}

pub(crate) struct TextLayout<'a> {
    pub(crate) viewport: Rect,
    pub(crate) lines: Vec<Line<'a>>,
    font: &'a SceneFont,
    horizontal: f32,
    top: f32,
    height: f32,
    advance: f32,
    presentation: Option<&'a Presentation>,
}

impl<'a> TextLayout<'a> {
    pub(crate) fn new(
        viewport: Rect,
        font: &'a SceneFont,
        text: &'a str,
        wrap: bool,
        horizontal: f32,
        vertical: f32,
        presentation: Option<&'a Presentation>,
    ) -> Self {
        let text = presentation.map_or(text, |view| &view.text);
        let lines = lines(text, |line| font.width(line), viewport.width(), wrap);
        let (height, advance) = font.layout();
        let occupied = height + (lines.len() - 1) as f32 * advance;
        let top = viewport.top + vertical * (viewport.height() - occupied).max(0.0);
        Self {
            viewport,
            lines,
            font,
            horizontal,
            top,
            height,
            advance,
            presentation,
        }
    }

    pub(crate) fn origin(&self, index: usize) -> Point {
        Point::new(
            self.viewport.left
                + self.horizontal * (self.viewport.width() - self.lines[index].width).max(0.0),
            self.top + index as f32 * self.advance,
        )
    }

    pub(crate) fn size(&self) -> [f32; 2] {
        [
            self.lines.iter().map(|line| line.width).fold(0.0, f32::max),
            self.height + (self.lines.len() - 1) as f32 * self.advance,
        ]
    }

    pub(crate) fn ink(&self) -> Rect {
        self.lines
            .iter()
            .enumerate()
            .map(|(index, line)| {
                let origin = self.origin(index);
                Rect::from_xywh(origin.x, origin.y, line.width + 1.0, self.height)
            })
            .reduce(Rect::join2)
            .unwrap_or_default()
    }

    fn line_index(&self, caret: Caret) -> usize {
        let index = self
            .lines
            .partition_point(|line| line.start <= caret.offset)
            - 1;
        if caret.upstream && index > 0 && self.lines[index - 1].end() == caret.offset {
            index - 1
        } else {
            index
        }
    }

    fn caret_at(&self, index: usize, offset: usize) -> Caret {
        Caret {
            offset,
            upstream: offset == self.lines[index].end(),
        }
    }

    fn x_at(&self, index: usize, offset: usize) -> f32 {
        let line = &self.lines[index];
        let prefix = &line.text[..offset.min(line.end()) - line.start];
        self.origin(index).x + self.font.width(prefix)
    }

    fn nearest(&self, index: usize, x: f32) -> Caret {
        let line = &self.lines[index];
        let mut boundaries: Vec<_> = line
            .text
            .grapheme_indices(true)
            .map(|(i, _)| line.start + i)
            .collect();
        boundaries.push(line.end());
        let after = boundaries.partition_point(|offset| self.x_at(index, *offset) < x);
        let nearest = match after {
            0 => boundaries[0],
            n if n == boundaries.len() => line.end(),
            n => {
                let (left, right) = (boundaries[n - 1], boundaries[n]);
                if x - self.x_at(index, left) <= self.x_at(index, right) - x {
                    left
                } else {
                    right
                }
            }
        };
        self.caret_at(index, nearest)
    }

    pub(crate) fn hit(&self, point: Point) -> Caret {
        let index = ((point.y - self.top) / self.advance) as usize;
        self.source_caret(self.nearest(index.min(self.lines.len() - 1), point.x))
    }

    pub(crate) fn caret_x(&self, caret: Caret) -> f32 {
        let caret = self.display_caret(caret);
        self.x_at(self.line_index(caret), caret.offset)
    }

    pub(crate) fn vertical(&self, caret: Caret, step: isize, x: f32) -> Caret {
        let index = self.line_index(self.display_caret(caret));
        let destination = index.saturating_add_signed(step).min(self.lines.len() - 1);
        if index == destination {
            caret
        } else {
            self.source_caret(self.nearest(destination, x))
        }
    }

    pub(crate) fn edge(&self, caret: Caret, end: bool) -> Caret {
        let index = self.line_index(self.display_caret(caret));
        let line = &self.lines[index];
        self.source_caret(self.caret_at(index, if end { line.end() } else { line.start }))
    }

    pub(crate) fn caret_rect(&self, caret: Caret) -> Rect {
        let caret = self.display_caret(caret);
        let index = self.line_index(caret);
        Rect::from_xywh(
            self.x_at(index, caret.offset),
            self.origin(index).y,
            1.0,
            self.height,
        )
    }

    pub(crate) fn highlights(&self, range: Range<usize>) -> impl Iterator<Item = Rect> + '_ {
        let range = self.presentation.map_or_else(
            || range.clone(), |view| view.display_offset(range.start)..view.display_offset(range.end),
        );
        self.lines
            .iter()
            .enumerate()
            .filter_map(move |(index, line)| {
                let start = line.start.max(range.start);
                let end = line.end().min(range.end);
                let newline = range.end > line.end()
                    && self
                        .lines
                        .get(index + 1)
                        .is_some_and(|next| next.start > line.end());
                if start > end || (start == end && !newline) || range.is_empty() {
                    return None;
                }
                let left = self.x_at(index, start);
                let width = self.x_at(index, end) - left + if newline { 2.0 } else { 0.0 };
                Some(Rect::from_xywh(
                    left,
                    self.origin(index).y,
                    width,
                    self.height,
                ))
            })
    }

    fn display_caret(&self, mut caret: Caret) -> Caret {
        if let Some(view) = self.presentation {
            caret.offset = view.display_offset(caret.offset);
        }
        caret
    }

    fn source_caret(&self, mut caret: Caret) -> Caret {
        if let Some(view) = self.presentation {
            caret.offset = view.source_offset(caret.offset);
        }
        caret
    }
}
