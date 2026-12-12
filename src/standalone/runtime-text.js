export function runtime_text() {
  return `
pub fn array_mutable(args: Vec<V>) -> V {
    V::resizable(as_array(&arg(&args, 0)).borrow().clone())
}

pub fn array_push(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    let value = arg(&args, 1);
    check_write(&items, &value);
    let mut items = mutable_array(&items).borrow_mut();
    items.push(value);
    V::Number(items.len() as f64)
}

pub fn array_pop(args: Vec<V>) -> V {
    mutable_array(&arg(&args, 0)).borrow_mut().pop().unwrap_or(V::Null)
}

pub fn array_get(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    index(&arg(&args, 1)).and_then(|i| as_array(&items).borrow().get(i).cloned()).unwrap_or(V::Null)
}

pub fn array_length(args: Vec<V>) -> V {
    V::Number(as_array(&arg(&args, 0)).borrow().len() as f64)
}

pub fn array_join(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    let separator = if args.len() > 1 { text(&args[1]) } else { "," };
    let joined = as_array(&items).borrow().iter().map(scalar).collect::<Vec<_>>().join(separator);
    V::text(joined)
}

pub fn string_includes(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).contains(text(&arg(&args, 1))))
}

pub fn string_startsWith(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).starts_with(text(&arg(&args, 1))))
}

pub fn string_endsWith(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).ends_with(text(&arg(&args, 1))))
}

pub fn string_toLower(args: Vec<V>) -> V {
    V::text(text(&arg(&args, 0)).to_ascii_lowercase())
}

pub fn string_split(args: Vec<V>) -> V {
    let value = arg(&args, 0);
    let separator = arg(&args, 1);
    let (value, separator) = (text(&value), text(&separator));
    if separator.is_empty() {
        return V::array(value.chars().map(|c| V::text(c.to_string())).collect());
    }
    V::array(value.split(separator).map(V::text).collect())
}

pub fn string_slice(args: Vec<V>) -> V {
    let start = whole_index(&arg(&args, 1));
    let count = if args.len() > 2 { whole_index(&args[2]).saturating_sub(start) } else { usize::MAX };
    V::text(text(&arg(&args, 0)).chars().skip(start).take(count).collect::<String>())
}

fn whole_index(value: &V) -> usize {
    let n = number(value);
    if !n.is_finite() || n.fract() != 0.0 { fault("Expected a whole-number index"); }
    n as usize
}

pub fn string_replaceAll(args: Vec<V>) -> V {
    let value = arg(&args, 0);
    let needle = arg(&args, 1);
    if text(&needle).is_empty() { return value; }
    V::text(text(&value).replace(text(&needle), text(&arg(&args, 2))))
}

pub fn number_parseFloat(args: Vec<V>) -> V {
    let value = arg(&args, 0);
    text(&value).trim_ascii().parse::<f64>().ok().filter(|value| value.is_finite())
        .map(V::Number).unwrap_or(V::Null)
}
`;
}
