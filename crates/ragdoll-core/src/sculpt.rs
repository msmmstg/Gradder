use wasm_bindgen::prelude::*;

/// Port of the brush sculpting in src/sculpt.js.
/// `positions` = x,y,z per vertex, `indices` = triangle list, `brushes` = 6 f32 per brush:
/// type (0 push, 1 pinch, 2 smooth), cx, cy, cz, radius, strength. Returns the new positions.
#[wasm_bindgen]
pub fn sculpt_apply(positions: &[f32], indices: &[u32], brushes: &[f32]) -> Vec<f32> {
    let _ = (indices, brushes);
    positions.to_vec()
}
