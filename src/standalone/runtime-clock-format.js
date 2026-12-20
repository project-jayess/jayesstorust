export const runtimeClockFormat = `
fn clock_offset(value: Option<&V>) -> (f64, f64, f64, f64, f64) {
    let Some(value) = value.filter(|value| !matches!(value, V::Null)) else {
        return (0.0, 0.0, 0.0, 0.0, 0.0);
    };
    with_object_fields(value, |fields| (
        calendar_option(fields, "years", 0.0), calendar_option(fields, "days", 0.0),
        calendar_option(fields, "hours", 0.0), calendar_option(fields, "minutes", 0.0),
        calendar_option(fields, "seconds", 0.0),
    ))
}

pub fn date_formatClock(args: Vec<V>) -> V {
    let options = with_object_fields(&args[1], |fields| {
        let zone = Rc::from(fields.get("timeZone").map_or("", text));
        let offset = clock_offset(fields.get("offset"));
        let cycle = calendar_option(fields, "hourCycle", 24.0);
        let show_date = match fields.get("showDate") {
            None => false,
            Some(V::Bool(value)) => *value,
            _ => fault("date.formatClock showDate requires a boolean"),
        };
        (zone, offset, cycle, show_date)
    });
    V::Text(jayess_zoned_date::format_clock(Rc::new(date_millis(&args[0])), options))
}
`;
