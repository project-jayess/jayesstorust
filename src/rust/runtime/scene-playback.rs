use crate::jayess_xml_tree::Element;

pub(crate) const PLAYBACK_ATTRIBUTES: &[&str] = &[
    "loopcount",
    "startframe",
    "endframe",
    "starttime",
    "endtime",
    "duration",
];

pub(crate) struct Playback {
    loops: Option<u64>,
    start_frame: Option<u64>,
    end_frame: Option<u64>,
    start_time: Option<u64>,
    end_time: Option<u64>,
    duration: Option<u64>,
}

impl Playback {
    pub(crate) fn parse(element: &Element) -> Result<Self, String> {
        let integer = |name| {
            element
                .attributes
                .get(name)
                .map(|value| value.parse::<u64>())
                .transpose()
                .map_err(|_| format!("'{name}' requires a nonnegative integer"))
        };
        let duration = integer("duration")?;
        if duration == Some(0) {
            return Err("'duration' must be positive".into());
        }
        Ok(Self {
            loops: integer("loopcount")?,
            start_frame: integer("startframe")?,
            end_frame: integer("endframe")?,
            start_time: integer("starttime")?,
            end_time: integer("endtime")?,
            duration,
        })
    }

    pub(crate) fn has_range(&self) -> bool {
        self.start_frame.is_some()
            || self.end_frame.is_some()
            || self.start_time.is_some()
            || self.end_time.is_some()
    }

    pub(crate) fn source_time(
        &self,
        elapsed: u64,
        source_duration: u64,
        frame_count: usize,
        frame_end: impl Fn(usize) -> u64,
    ) -> u64 {
        let index = |frame: u64| (frame % frame_count as u64) as usize;
        let start = self
            .start_time
            .map(|ms| ms % source_duration)
            .unwrap_or_else(|| {
                self.start_frame
                    .map(index)
                    .and_then(|frame| frame.checked_sub(1))
                    .map(&frame_end)
                    .unwrap_or(0)
            });
        let end = self
            .end_time
            .map(|ms| ms % source_duration)
            .unwrap_or_else(|| {
                self.end_frame
                    .map(index)
                    .map(frame_end)
                    .unwrap_or(source_duration)
            });
        let span = if end > start {
            end - start
        } else {
            source_duration - start + end
        };
        let duration = self.duration.unwrap_or(span);
        let offset = match self.loops {
            Some(0) => 0,
            Some(count) if elapsed / duration >= count => span - 1,
            _ => {
                ((u128::from(elapsed % duration) * u128::from(span)) / u128::from(duration)) as u64
            }
        };
        ((u128::from(start) + u128::from(offset)) % u128::from(source_duration)) as u64
    }
}
