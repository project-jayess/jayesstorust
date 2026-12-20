import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";

const channels = ["red", "green", "blue", "alpha"];
const tuple = `(${channels.join(", ")})`;

export function emitColor(operation, args) {
  const names = args.map((_, index) => `arg${index}`);
  const setup = args.map((argument, index) => `let ${names[index]} = ${argument};`).join(" ");
  const bad = emitThrow(`"${operation}: expected integer RGB channels in 0..255 and alpha in 0..1"`);
  const validate = `let checked = |${tuple}: (f64, f64, f64, f64)| {
    if !crate::valid_gui_color(${tuple}) { ${bad} }
    ${tuple}
  };`;
  const name = operation.slice("color.".length);
  return `{ ${setup} ${validate} ${colorBody(name, names)} }`;
}

function colorBody(name, [first, second, third, fourth]) {
  const values = emitAggregate(channels);
  const from = (color) => `let ${tuple} = checked(${color}); ${values}`;
  if (name === "rgb" || name === "rgba") return from(`(${first}, ${second}, ${third}, ${fourth ?? "1.0"})`);
  if (name === "parse") return from(`crate::parse_gui_color(&${first}).unwrap_or_else(|| {
    ${emitThrow('"color.parse: invalid color text"')}
  })`);
  const source = `let ${tuple} = checked(${first});`;
  if (name === "toHex") return `${source}
    std::rc::Rc::<str>::from(crate::gui_color_hex(${tuple}))`;
  if (name === "withAlpha") return `${source} ${from(`(red, green, blue, ${second})`)}`;
  if (!["mix", "lighten", "darken"].includes(name)) throw new TypeError(`Unsupported color intrinsic: ${name}`);
  const mix = name === "mix";
  const target = mix ? `checked(${second})`
    : name === "lighten" ? "(255.0, 255.0, 255.0, alpha)" : "(0.0, 0.0, 0.0, alpha)";
  return `${source}
    let target = ${target};
    let ${tuple} = crate::mix_gui_color(${tuple}, target, ${mix ? third : second}).unwrap_or_else(|| {
      ${emitThrow(`"color.${name}: expected an amount in 0..1"`)}
    });
    ${values}
  `;
}
