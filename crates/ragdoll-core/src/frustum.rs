use wasm_bindgen::prelude::*;

/// Port of src/frustum.js. `view_proj` = projection * view (16 f32, column-major).
/// `spheres` = x,y,z,r per sphere. Returns 1 (visible) or 0 per sphere.
#[wasm_bindgen]
pub fn frustum_cull(view_proj: &[f32], spheres: &[f32]) -> Vec<u8> {
    let m: Vec<f64> = view_proj.iter().map(|&v| v as f64).collect();
    // Same plane order and signs as three's Frustum.setFromProjectionMatrix (WebGL depth).
    let rows = |a: usize, s: f64| [m[3] + s * m[a], m[7] + s * m[4 + a], m[11] + s * m[8 + a], m[15] + s * m[12 + a]];
    let planes: Vec<[f64; 4]> = [rows(0, -1.0), rows(0, 1.0), rows(1, 1.0), rows(1, -1.0), rows(2, -1.0), rows(2, 1.0)]
        .into_iter()
        .map(|p| {
            let inv = 1.0 / (p[0] * p[0] + p[1] * p[1] + p[2] * p[2]).sqrt();
            [p[0] * inv, p[1] * inv, p[2] * inv, p[3] * inv]
        })
        .collect();
    spheres
        .chunks_exact(4)
        .map(|s| {
            let (x, y, z, r) = (s[0] as f64, s[1] as f64, s[2] as f64, s[3] as f64);
            planes.iter().all(|p| p[0] * x + p[1] * y + p[2] * z + p[3] >= -r) as u8
        })
        .collect()
}
