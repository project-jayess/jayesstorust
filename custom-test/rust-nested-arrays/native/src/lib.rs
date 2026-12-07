pub fn transpose(matrix: [[f64; 2]; 2]) -> [[f64; 2]; 2] {
    let [[a, b], [c, d]] = matrix;
    [[a, c], [b, d]]
}

pub fn echo(values: Option<&[[String; 1]; 2]>) -> Option<&[[String; 1]; 2]> {
    values
}
