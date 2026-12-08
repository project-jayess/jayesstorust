export const usesTypedThrowRuntime = (code) => /crate::(?:JayessTypedThrow|jayess_throw_typed)\b/u.test(code);

export const typedThrowRuntime = `
struct JayessTypedThrow {
    shape: &'static str,
    description: &'static str,
    value: JayessLocalThrow,
}

impl JayessTypedThrow {
    fn take<T: 'static>(&mut self) -> T {
        self.value.take_value()
    }

    fn describe(&mut self) -> String {
        match self.value.take() {
            Some(value) if value.is::<f64>() => value.downcast::<f64>().unwrap().to_string(),
            Some(value) if value.is::<bool>() => value.downcast::<bool>().unwrap().to_string(),
            _ => self.description.to_owned(),
        }
    }
}

fn jayess_throw_typed<T: 'static>(shape: &'static str, description: &'static str, value: T) -> ! {
    std::panic::resume_unwind(Box::new(JayessTypedThrow { shape, description, value: JayessLocalThrow::new(value) }));
}
`;
