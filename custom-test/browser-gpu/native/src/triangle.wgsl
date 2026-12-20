struct Vertex {
    @builtin(position) position: vec4f,
    @location(0) color: vec3f,
}

@vertex fn vertex(@builtin(vertex_index) index: u32, @builtin(instance_index) instance: u32) -> Vertex {
    let corners = array(vec2f(0.0, 0.60), vec2f(-0.54, -0.32), vec2f(0.54, -0.32));
    let angle = f32(instance / 2) / 180.0;
    let p = corners[index];
    let rotated = vec2f(p.x * cos(angle) - p.y * sin(angle), p.x * sin(angle) + p.y * cos(angle));
    let cool = array(vec3f(0.32, 0.94, 0.85), vec3f(0.16, 0.35, 0.97), vec3f(0.61, 0.46, 0.98));
    let warm = array(vec3f(1.0, 0.73, 0.24), vec3f(0.98, 0.29, 0.30), vec3f(0.97, 0.46, 0.16));
    return Vertex(vec4f(rotated, 0.0, 1.0), select(cool[index], warm[index], instance % 2 == 1));
}

@fragment fn fragment(input: Vertex) -> @location(0) vec4f {
    return vec4f(input.color, 1.0);
}
