export function byteCollection(shape) {
  return (shape.form === "vector" || shape.form === "slice" || shape.form === "array") && shape.item === "u8";
}

export function byteReference(shape) {
  return shape.form === "byteView" || shape.form === "byteMut";
}
