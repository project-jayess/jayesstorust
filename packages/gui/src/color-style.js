export function pickerStyle({
  fill = "#fff", textColor = "#193650", outline = "#91a6bb", focusOutline = "#2467a1",
  tabFill = "#edf3f9", activeFill = "#2b5b85", activeText = "#fff",
  fieldFill = "#f7faff", errorOutline = "#a94040", checkerLight = "#fff", checkerDark = "#d9e2eb",
  fontFamily = "", fontSize = 13, cornerRadius = 4, padding = 5,
}) {
  return { fill, textColor, outline, focusOutline, tabFill, activeFill, activeText,
    fieldFill, errorOutline, checkerLight, checkerDark, fontFamily, fontSize, cornerRadius, padding };
}
