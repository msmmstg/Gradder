use wasm_bindgen::prelude::*;

type V = [f64; 3];

fn vertex_normals(pos: &[f32], indices: &[u32]) -> Vec<V> {
    let p = |i: usize| -> V { [pos[i * 3] as f64, pos[i * 3 + 1] as f64, pos[i * 3 + 2] as f64] };
    let mut nor = vec![[0.0; 3]; pos.len() / 3];
    for t in indices.chunks_exact(3) {
        let (a, b, c) = (t[0] as usize, t[1] as usize, t[2] as usize);
        let (pa, pb, pc) = (p(a), p(b), p(c));
        let cb = [pc[0] - pb[0], pc[1] - pb[1], pc[2] - pb[2]];
        let ab = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
        let f = [
            cb[1] * ab[2] - cb[2] * ab[1],
            cb[2] * ab[0] - cb[0] * ab[2],
            cb[0] * ab[1] - cb[1] * ab[0],
        ];
        for &i in &[a, b, c] {
            for k in 0..3 {
                nor[i][k] += f[k];
            }
        }
    }
    for n in nor.iter_mut() {
        let l = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt();
        let l = if l == 0.0 { 1.0 } else { l };
        for k in 0..3 {
            n[k] /= l;
        }
    }
    nor
}

/// Port of the brush sculpting in src/sculpt.js.
/// `positions` = x,y,z per vertex, `indices` = triangle list, `brushes` = 6 f32 per brush:
/// type (0 push, 1 pinch, 2 smooth), cx, cy, cz, radius, strength. Returns the new positions.
#[wasm_bindgen]
pub fn sculpt_apply(positions: &[f32], indices: &[u32], brushes: &[f32]) -> Vec<f32> {
    let n = positions.len() / 3;
    let mut nbr: Vec<Vec<usize>> = vec![Vec::new(); n];
    for t in indices.chunks_exact(3) {
        for k in 0..3 {
            let (a, b, c) = (t[k] as usize, t[(k + 1) % 3] as usize, t[(k + 2) % 3] as usize);
            for o in [b, c] {
                if !nbr[a].contains(&o) {
                    nbr[a].push(o);
                }
            }
        }
    }
    let mut pos = positions.to_vec();
    for b in brushes.chunks_exact(6) {
        let c = [b[1] as f64, b[2] as f64, b[3] as f64];
        let (radius, strength) = (b[4] as f64, b[5] as f64);
        let nor = vertex_normals(&pos, indices);
        let mut next = pos.clone();
        for i in 0..n {
            let v = [pos[i * 3] as f64, pos[i * 3 + 1] as f64, pos[i * 3 + 2] as f64];
            let d = ((v[0] - c[0]).powi(2) + (v[1] - c[1]).powi(2) + (v[2] - c[2]).powi(2)).sqrt();
            if d >= radius {
                continue;
            }
            let t = 1.0 - d / radius;
            let w = t * t * (3.0 - 2.0 * t);
            let r: V = match b[0] as i32 {
                0 => {
                    let s = strength * radius * w;
                    [v[0] + nor[i][0] * s, v[1] + nor[i][1] * s, v[2] + nor[i][2] * s]
                }
                1 => {
                    let a = w * strength;
                    [v[0] + (c[0] - v[0]) * a, v[1] + (c[1] - v[1]) * a, v[2] + (c[2] - v[2]) * a]
                }
                _ => {
                    let mut m = [0.0; 3];
                    for &j in &nbr[i] {
                        for k in 0..3 {
                            m[k] += pos[j * 3 + k] as f64;
                        }
                    }
                    let cnt = nbr[i].len() as f64;
                    let a = (w * strength).min(1.0);
                    [0, 1, 2].map(|k| v[k] + (m[k] / cnt - v[k]) * a)
                }
            };
            for k in 0..3 {
                next[i * 3 + k] = r[k] as f32;
            }
        }
        pos = next;
    }
    pos
}
