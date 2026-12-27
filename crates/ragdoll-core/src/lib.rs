//! Rust ports of the ragdoll game's hot code. One module per file, one owner per module.
//! All matrices are column-major f32 slices (three.js `Matrix4.elements`).
pub mod frustum;
pub mod occlusion;
pub mod sculpt;
pub mod textures;
