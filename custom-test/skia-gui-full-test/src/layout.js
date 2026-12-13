export function controlTheme() {
  return { fontFamily: "qa-ui", fontSize: 15, fill: "#ffffff", textColor: "#17283b",
    hoverFill: "#e0eff3", pressedFill: "#bfdde6", disabledFill: "#e2e9ee",
    outline: "#8399aa", focusOutline: "#b25e0b", cornerRadius: 6, padding: 9 };
}

export function Label({ x = 0, y = 0, w = 440, h = 22, children }) {
  return <text x={x} y={y} w={w} h={h} font-family="qa-ui" font-size="15"
    font-color="#1c3247" text-align-y="middle" pointer-events="none">{children}</text>;
}

export function Hint({ x = 0, y = 0, w = 440, h = 38, children }) {
  return <text x={x} y={y} w={w} h={h} font-family="qa-ui" font-size="13"
    font-color="#42596e" pointer-events="none">{children}</text>;
}

export function Panel({ x = 0, y = 0, w, h, title, children }) {
  return <group x={x} y={y} w={w} h={h}>
    <rectangle w={w} h={h} fill="#ffffff" outline="#d0dee8" corners="9" pointer-events="none"/>
    <text x="14" y="10" w={w - 28} h="25" font-family="qa-ui" font-size="19"
      font-color="#143048" pointer-events="none">{title}</text>
    {children}
  </group>;
}
