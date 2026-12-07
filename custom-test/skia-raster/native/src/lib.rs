use skia_safe::{Color, EncodedImageFormat, Paint, Rect, Surface};
use std::{env, fs, io};

pub fn render_scene(width: f64, height: f64) -> f64 {
    match save_scene(width, height) {
        Ok(()) => 42.0,
        Err(error) => {
            eprintln!("Skia raster probe failed: {error}");
            1.0
        }
    }
}

pub fn scene(width: f64, height: f64) -> io::Result<Surface> {
    let dimension = |value: f64| {
        if (1.0..=2048.0).contains(&value) && value.fract() == 0.0 {
            Ok(value as i32)
        } else {
            Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "expected an integer size from 1 to 2048",
            ))
        }
    };
    let size = (dimension(width)?, dimension(height)?);
    let mut raster = Surface::new_raster_n32_premul(size)
        .ok_or_else(|| io::Error::other("Skia could not allocate the raster surface"))?;
    let canvas = raster.canvas();
    canvas.clear(Color::from_rgb(20, 31, 50));

    let mut fill = Paint::default();
    fill.set_anti_alias(true);
    fill.set_color(Color::from_rgb(53, 201, 172));
    let (w, h) = (width as f32, height as f32);
    canvas.draw_rect(
        Rect::from_xywh(w * 0.10, h * 0.20, w * 0.8, h * 0.60),
        &fill,
    );
    fill.set_color(Color::from_rgb(255, 215, 119));
    canvas.draw_circle((w * 0.5, h * 0.5), h * 0.23, &fill);

    Ok(raster)
}

fn save_scene(width: f64, height: f64) -> io::Result<()> {
    let png = scene(width, height)?
        .image_snapshot()
        .encode_to_data(EncodedImageFormat::PNG)
        .ok_or_else(|| io::Error::other("Skia could not encode the raster surface"))?;
    fs::write(
        env::current_exe()?.with_file_name("skia-scene.png"),
        png.as_bytes(),
    )
}
