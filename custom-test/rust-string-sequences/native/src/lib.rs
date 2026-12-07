pub fn extend_text(mut labels: Vec<String>) -> Vec<String> {
    labels.push("終".to_owned());
    labels
}

pub fn tail_text(labels: &[String]) -> &[String] {
    &labels[1..]
}

pub fn optional_text(labels: Option<&[String]>) -> Option<&[String]> {
    labels
}

pub fn borrowed_tail(mut labels: Vec<&str>) -> Vec<&str> {
    labels.remove(0);
    labels
}

pub fn matches_labels(labels: Option<&[&str]>) -> bool {
    labels == Some(&["é", "終"])
}

pub fn static_labels() -> &'static [&'static str] {
    &["é", "終"]
}
