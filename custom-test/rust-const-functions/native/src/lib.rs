mod shapes {
    type Row<const N: usize> = [i16; N];

    pub fn copy_row<'a, const N: usize>(values: &'a Row<{ N }>) -> &'a Row<N> {
        values
    }

    pub fn dimensions<const WIDTH: usize, const HEIGHT: usize>(
        values: &[[i16; WIDTH]; HEIGHT],
    ) -> ([usize; 2], i16) {
        ([HEIGHT, WIDTH], values.iter().flatten().copied().sum())
    }
}

pub use self::shapes::{copy_row, dimensions};

pub fn combine<const N: usize>(rows: (Box<[i16; N]>, Option<[i16; N]>)) -> [i16; N] {
    let (mut left, right) = rows;
    if let Some(right) = right {
        for (value, extra) in left.iter_mut().zip(right) {
            *value += extra;
        }
    }
    *left
}

pub fn missing<const N: usize>() -> [i16; N] {
    [0; N]
}
