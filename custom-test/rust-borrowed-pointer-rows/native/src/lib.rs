use std::{pin::Pin, rc::Rc, sync::Arc};

type View<'a> = (&'a str, &'a [u8]);

pub fn copy_pair<'a>(input: &Rc<View<'a>>) -> Arc<View<'a>> {
    Arc::new(**input)
}

pub fn pinned_rows<'a>(input: &[Option<Pin<Arc<View<'a>>>>]) -> Vec<Option<Pin<Arc<View<'a>>>>> {
    input.to_vec()
}

pub fn boxed_rows(input: Option<Box<[Pin<Box<&str>>]>>) -> Vec<Pin<Box<&str>>> {
    input.map_or_else(Vec::new, |rows| rows.into_vec())
}

pub fn slice_rows<'a>(input: Vec<Pin<Rc<[&'a str]>>>) -> Vec<Pin<Rc<[&'a str]>>> {
    input
}
