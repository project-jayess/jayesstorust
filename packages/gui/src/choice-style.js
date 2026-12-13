export function choiceStyle({
  fill = "#fff", outline = "#60758b", focusOutline = "#306aa6", textColor = "#172338",
  optionFill = "#fff", optionText = "#172338", activeFill = "#245488", activeText = "#fff",
  disabledFill = null, disabledText = "#657187", fontFamily = "", fontSize = 14,
  padding = 6, cornerRadius = 5, outlineWidth = 1, focusWidth = 1,
}, disabledDefault = null) {
  return { fill, outline, focusOutline, textColor, optionFill, optionText, activeFill, activeText,
    disabledFill: disabledFill ?? disabledDefault ?? fill, disabledText, fontFamily, fontSize,
    padding, cornerRadius, outlineWidth, focusWidth };
}
