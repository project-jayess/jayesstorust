use syn::{GenericArgument, PathArguments, Type};

pub(crate) fn range_iterator(value: &Type) -> Option<String> {
    let Type::Path(path) = value else { return None };
    if path.qself.is_some() {
        return None;
    }
    let mut parts = path.path.segments.iter();
    let last = parts.next_back()?;
    let mut prefix = String::new();
    for part in parts {
        if !matches!(part.arguments, PathArguments::None) {
            return None;
        }
        prefix.push_str(&part.ident.to_string());
        prefix.push_str("::");
    }
    let PathArguments::AngleBracketed(arguments) = &last.arguments else {
        return None;
    };
    let mut arguments = arguments.args.iter();
    let (Some(GenericArgument::Type(item)), None) = (arguments.next(), arguments.next()) else {
        return None;
    };
    let name = last.ident.to_string();
    let item = match name.as_str() {
        "Range" | "RangeFrom" | "RangeInclusive"
            if matches!(prefix.as_str(), "" | "std::ops::" | "core::ops::") =>
        {
            range_element(item)?
        }
        "Take" | "Skip" | "StepBy" | "Rev" | "Fuse" | "Peekable"
            if matches!(prefix.as_str(), "" | "std::iter::" | "core::iter::") =>
        {
            range_iterator(item)?
        }
        _ => return None,
    };
    Some(format!("{name}<{item}>"))
}

fn range_element(value: &Type) -> Option<String> {
    let Type::Path(path) = value else { return None };
    let name = path.path.get_ident()?.to_string();
    matches!(
        name.as_str(),
        "char"
            | "i8"
            | "i16"
            | "i32"
            | "i64"
            | "i128"
            | "isize"
            | "u8"
            | "u16"
            | "u32"
            | "u64"
            | "u128"
            | "usize"
    )
    .then_some(name)
}
