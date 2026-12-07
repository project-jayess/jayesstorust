const subset = ["a", "p", "ul", "li", "pre", "code", "h1", "h2", "h3", "h4", "h5", "h6"];

export function emitHtmlSanitize(input, escape) {
  const allowed = subset.flatMap((name) => [name, `/${name}`]).map((name) => `"${name}"`).join(" | ");
  return `{
    let input = ${input};
    let escape = ${escape};
    let mut output = String::new();
    let allowed_href = |href: &str| {
      !href.chars().any(|ch| ch.is_control() || ch.is_whitespace() || matches!(ch, '\\\\' | '<' | '>')) &&
        (["http://", "https://", "#", "mailto:"].iter().any(|prefix| href.starts_with(prefix)) ||
          (href.starts_with('/') && !href.starts_with("//")))
    };
    for segment in input.split_inclusive('>') {
      let Some((text, candidate)) = segment.split_once('<') else {
        escape(segment, false, &mut output);
        continue;
      };
      escape(text, false, &mut output);
      if let Some(tag) = candidate.strip_suffix('>') {
        if matches!(tag, ${allowed}) {
          output.push('<'); output.push_str(tag); output.push('>');
          continue;
        }
        if let Some(href) = tag.strip_prefix("a href=\\"").and_then(|rest| rest.strip_suffix('"')) {
          if !href.contains('"') && allowed_href(href) {
            output.push_str("<a href=\\"");
            escape(href, true, &mut output);
            output.push_str("\\">");
            continue;
          }
        }
      }
      output.push_str("&lt;");
      escape(candidate, false, &mut output);
    }
    std::rc::Rc::<str>::from(output)
  }`;
}
