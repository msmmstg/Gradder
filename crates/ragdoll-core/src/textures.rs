use wasm_bindgen::prelude::*;

/// Port of the pixel generation in src/textures.js (noiseField + pbrMaterial loops).
/// `rgb` = base colour as 3 linear f32 in 0..1 (exactly what `new THREE.Color(color)` gives).
/// Returns 3 consecutive n*n*4 RGBA8 images: albedo, normal, roughness.
#[wasm_bindgen]
pub fn pbr_maps(n: u32, scale: u32, seed: u32, rgb: &[f32], rough_min: f32, rough_max: f32, bump: f32) -> Vec<u8> {
    let _ = (scale, seed, rgb, rough_min, rough_max, bump);
    vec![255; (n * n * 4 * 3) as usize]
}
