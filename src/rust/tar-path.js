export const tarPath = String.raw`
  fn valid_path(path: &str) -> bool {
    !path.contains(['\\', ':', '\0']) &&
      path.split('/').all(|segment| !matches!(segment, "" | "." | ".."))
  }
`;
