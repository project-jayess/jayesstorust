export const repeatText = `
fn jayess_repeat_text(text: &str, count: usize) -> Option<std::rc::Rc<str>> {
    let capacity = text.len().checked_mul(count)?;
    let mut output = String::new();
    output.try_reserve_exact(capacity).ok()?;
    if !text.is_empty() {
        for _ in 0..count { output.push_str(text); }
    }
    Some(std::rc::Rc::from(output))
}
`;

export const padText = `
fn jayess_pad_text(text: &std::rc::Rc<str>, size: usize, fill: &str, before: bool) -> Option<std::rc::Rc<str>> {
    let missing = size.saturating_sub(text.chars().count());
    let width = fill.chars().count();
    if missing == 0 || width == 0 { return Some(text.clone()); }
    let partial = fill.chars().take(missing % width).map(char::len_utf8).sum::<usize>();
    let capacity = (missing / width).checked_mul(fill.len())?
        .checked_add(partial)?.checked_add(text.len())?;
    let mut output = String::new();
    output.try_reserve_exact(capacity).ok()?;
    if !before { output.push_str(text); }
    output.extend(fill.chars().cycle().take(missing));
    if before { output.push_str(text); }
    Some(std::rc::Rc::from(output))
}
`;
