export const markdownTokens = `
  enum MarkdownToken { Heading(usize, String), Paragraph(String), Item(String), Code(String, String) }

  impl MarkdownToken {
    fn fields(self) -> (&'static str, Option<f64>, Option<String>, String) {
      match self {
        Self::Heading(level, text) => ("heading", Some(level as f64), None, text),
        Self::Paragraph(text) => ("paragraph", None, None, text),
        Self::Item(text) => ("listItem", None, None, text),
        Self::Code(language, text) => ("code", None, Some(language), text),
      }
    }
  }

  fn markdown_parse_tokens(input: &str) -> Result<Vec<MarkdownToken>, &'static str> {
    let mut lines = input.lines();
    let mut tokens = Vec::new();
    let mut paragraph = Vec::new();
    let flush = |tokens: &mut Vec<MarkdownToken>, paragraph: &mut Vec<&str>| {
      if !paragraph.is_empty() { tokens.push(MarkdownToken::Paragraph(paragraph.join(" "))); paragraph.clear(); }
    };
    while let Some(line) = lines.next() {
      let trimmed = line.trim();
      let heading = trimmed.bytes().take_while(|byte| *byte == b'#').count();
      let fence = "\x60\x60\x60";
      let token = if let Some(language) = trimmed.strip_prefix(fence) {
        let mut body = Vec::new();
        loop {
          match lines.next() {
            Some(line) if line.trim() == fence => break,
            Some(line) => body.push(line),
            None => return Err("unclosed code fence"),
          }
        }
        MarkdownToken::Code(language.trim().to_owned(), body.join("\\n"))
      } else if (1..=6).contains(&heading) && trimmed.as_bytes().get(heading) == Some(&b' ') {
        MarkdownToken::Heading(heading, trimmed[heading..].trim().to_owned())
      } else if let Some(item) = trimmed.strip_prefix("- ") {
        MarkdownToken::Item(item.to_owned())
      } else {
        if trimmed.is_empty() { flush(&mut tokens, &mut paragraph); }
        else { paragraph.push(trimmed); }
        continue;
      };
      flush(&mut tokens, &mut paragraph);
      tokens.push(token);
    }
    flush(&mut tokens, &mut paragraph);
    Ok(tokens)
  }
`;
