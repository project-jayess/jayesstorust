export function calendarStyle({
  fill = "#fff", textColor = "#17324d", outline = "#91a6bb", focusOutline = "#275b8e",
  headerFill = "#edf3f9", cellFill = "#fff", cellOutline = "#dce6ef",
  rangeFill = "#dbeafb", selectedFill = "#245488", selectedText = "#fff",
  todayFill = "#e3f3ec", todayText = "#136850", unavailableFill = "#f3f5f8", unavailableText = "#6e7d8e",
  fontFamily = "", fontSize = 14, padding = 5, cornerRadius = 4,
}) {
  return { fill, textColor, outline, focusOutline, headerFill, cellFill, cellOutline,
    rangeFill, selectedFill, selectedText, todayFill, todayText, unavailableFill, unavailableText,
    fontFamily, fontSize, padding, cornerRadius };
}
