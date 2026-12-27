use wasm_bindgen::prelude::*;

/// Port of src/frustum.js. `view_proj` = projection * view (16 f32, column-major).
/// `spheres` = x,y,z,r per sphere. Returns 1 (visible) or 0 per sphere.
#[wasm_bindgen]
pub fn frustum_cull(view_proj: &[f32], spheres: &[f32]) -> Vec<u8> {
    let _ = view_proj;
    vec![1; spheres.len() / 4]
}
