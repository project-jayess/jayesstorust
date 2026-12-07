extern crate alloc;

type LabeledPair = (alloc::string::String, [core::primitive::f64; 2]);

pub fn update(value: ::std::boxed::Box<LabeledPair>) -> alloc::boxed::Box<LabeledPair> {
    let (text, [first, second]) = *value;
    Box::new((text, [second, first]))
}

pub fn boxed_option(value: Box<Option<f64>>) -> Box<Option<f64>> {
    value
}

type Flags = core::option::Option<alloc::boxed::Box<alloc::vec::Vec<bool>>>;

pub fn optional_box(value: Flags) -> Flags {
    value
}

pub fn borrowed(value: Box<&str>) -> Box<&str> {
    value
}

pub fn borrowed_option(value: &std::boxed::Box<Option<i16>>) -> &Box<Option<i16>> {
    value
}

pub fn borrowed_buffers(value: &Box<[[u8; 2]]>) -> &Box<[[u8; 2]]> {
    value
}
