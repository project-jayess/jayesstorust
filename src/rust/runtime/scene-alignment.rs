use crate::jayess_xml_tree::Element;

#[derive(Clone, Copy)]
pub(crate) enum Distribution {
    Start,
    Center,
    End,
    Between,
    Around,
    Evenly,
}

impl Distribution {
    pub(crate) fn parse(element: &Element, key: &str) -> Result<Self, String> {
        let value = element.attributes.get(key).map(String::as_str);
        match value {
            None | Some("start") => Ok(Self::Start),
            Some("center") => Ok(Self::Center),
            Some("end") => Ok(Self::End),
            Some("space-between") if key == "justify" => Ok(Self::Between),
            Some("space-around") if key == "justify" => Ok(Self::Around),
            Some("space-evenly") if key == "justify" => Ok(Self::Evenly),
            _ => Err(format!("unsupported '{key}' value on <{}>", element.name)),
        }
    }

    pub(crate) fn spacing(self, available: f32, count: usize) -> (f32, f32) {
        if count == 0 {
            return (0.0, 0.0);
        }
        let count = count as f32;
        match self {
            Self::Center => (available / 2.0, 0.0),
            Self::End => (available, 0.0),
            Self::Between if count > 1.0 => (0.0, available / (count - 1.0)),
            Self::Around => (available / count / 2.0, available / count),
            Self::Evenly => {
                let space = available / (count + 1.0);
                (space, space)
            }
            _ => (0.0, 0.0),
        }
    }
}
