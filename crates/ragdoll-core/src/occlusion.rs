use wasm_bindgen::prelude::*;

struct Rect { d: f64, x0: i32, x1: i32, y0: i32, y1: i32 }

fn project(v: &[f32], p: &[f32], w: i32, h: i32, c: [f64; 3], r: f64, frac: f64, conservative: bool) -> Option<Rect> {
    let (v, p) = (|i: usize| v[i] as f64, |i: usize| p[i] as f64);
    let vx = v(0) * c[0] + v(4) * c[1] + v(8) * c[2] + v(12);
    let vy = v(1) * c[0] + v(5) * c[1] + v(9) * c[2] + v(13);
    let d = -(v(2) * c[0] + v(6) * c[1] + v(10) * c[2] + v(14));
    if d - r <= 0.1 { return None; }
    let (wf, hf) = (w as f64, h as f64);
    let cx = (p(0) * vx / d * 0.5 + 0.5) * wf;
    let cy = (0.5 - p(5) * vy / d * 0.5) * hf;
    let (mut k, mut pad) = (1.0, 0.0);
    if conservative {
        let cos = (d / (vx * vx + vy * vy + d * d).sqrt()).max(0.05);
        k = 1.0 / (cos * cos);
        pad = 2.0;
    }
    let hx = r * frac * k * p(0) / d * 0.5 * wf + pad;
    let hy = r * frac * k * p(5) / d * 0.5 * hf + pad;
    let (x0, x1, y0, y1) = if conservative {
        ((cx - hx).floor(), (cx + hx).ceil() - 1.0, (cy - hy).floor(), (cy + hy).ceil() - 1.0)
    } else {
        ((cx - hx - 0.5).ceil(), (cx + hx - 0.5).floor(), (cy - hy - 0.5).ceil(), (cy + hy - 0.5).floor())
    };
    let cl = |a: f64, lo: i32, hi: i32| a.max(lo as f64).min(hi as f64) as i32;
    let rect = Rect { d, x0: cl(x0, 0, w), x1: cl(x1, -1, w - 1), y0: cl(y0, 0, h), y1: cl(y1, -1, h - 1) };
    (rect.x0 <= rect.x1 && rect.y0 <= rect.y1).then_some(rect)
}

/// Port of src/occlusion.js. `view` and `proj` are 16 f32 each (column-major).
/// `spheres` = x,y,z,r per sphere, sorted nearest-first by the caller. Each sphere is
/// tested against the depth buffer; if it is not occluded it is then added as an occluder
/// with radius `occluder_radius`. Returns 1 (visible) or 0 (occluded) per sphere.
#[wasm_bindgen]
pub fn occlusion_cull(view: &[f32], proj: &[f32], width: u32, height: u32, spheres: &[f32], occluder_radius: f32) -> Vec<u8> {
    let (w, h) = (width as i32, height as i32);
    let mut depth = vec![f32::INFINITY; (width * height) as usize];
    let mut out = Vec::with_capacity(spheres.len() / 4);
    for s in spheres.chunks_exact(4) {
        let c = [s[0] as f64, s[1] as f64, s[2] as f64];
        let r = s[3] as f64;
        let occluded = project(view, proj, w, h, c, r, 1.0, true).is_some_and(|q| {
            let z = q.d - r;
            (q.y0..=q.y1).all(|y| (q.x0..=q.x1).all(|x| (depth[(y * w + x) as usize] as f64) < z))
        });
        out.push(!occluded as u8);
        if occluded { continue; }
        let r = occluder_radius as f64;
        if let Some(q) = project(view, proj, w, h, c, r, std::f64::consts::FRAC_1_SQRT_2, false) {
            let z = (q.d + r) as f32;
            for y in q.y0..=q.y1 {
                for x in q.x0..=q.x1 {
                    let i = (y * w + x) as usize;
                    if z < depth[i] { depth[i] = z; }
                }
            }
        }
    }
    out
}
