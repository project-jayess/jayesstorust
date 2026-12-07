use crate::jayess_xml_tree::Element;

pub(crate) type Size = (f32, f32);

pub(crate) const BOX_ATTRIBUTES: &[&str] = &[
    "width",
    "height",
    "w",
    "h",
    "min-width",
    "min-height",
    "max-width",
    "max-height",
];

pub(crate) fn box_size(
    element: &Element,
    basis: Size,
    fallback: Option<Size>,
) -> Result<Size, String> {
    let axis = |name, alias, minimum, maximum, basis, fallback| {
        let key = if element.attributes.contains_key(alias) {
            alias
        } else {
            name
        };
        let size = length(element, key, basis)?
            .or(fallback)
            .ok_or_else(|| format!("missing '{name}' on <{}>", element.name))?;
        let (min, max) = bounds(element, minimum, maximum, basis)?;
        Ok::<_, String>(size.clamp(min, max))
    };
    Ok((
        axis(
            "width",
            "w",
            "min-width",
            "max-width",
            basis.0,
            fallback.map(|size| size.0),
        )?,
        axis(
            "height",
            "h",
            "min-height",
            "max-height",
            basis.1,
            fallback.map(|size| size.1),
        )?,
    ))
}

pub(crate) fn bounds(element: &Element, min: &str, max: &str, basis: f32) -> Result<Size, String> {
    let min = length(element, min, basis)?.unwrap_or(0.0);
    let max = length(element, max, basis)?.unwrap_or(f32::INFINITY);
    Ok((min, max.max(min)))
}

pub(crate) fn length(element: &Element, key: &str, basis: f32) -> Result<Option<f32>, String> {
    let Some(source) = element.attributes.get(key) else {
        return Ok(None);
    };
    let text = source.trim();
    let percent = text.strip_suffix('%');
    percent
        .unwrap_or(text)
        .parse::<f32>()
        .ok()
        .filter(|value| value.is_finite() && *value >= 0.0)
        .map(|value| {
            if percent.is_some() {
                (value / 100.0) * basis
            } else {
                value
            }
        })
        .filter(|value| value.is_finite() && *value >= 0.0)
        .map(Some)
        .ok_or_else(|| {
            format!(
                "'{key}' requires a finite nonnegative length on <{}>",
                element.name
            )
        })
}
