use wasm_bindgen::prelude::*;

fn noise_field(n: usize, scale: u32, seed: u32) -> Vec<f32> {
    let mut g = vec![0f32; n * n];
    let mut s = seed as f64;
    let mut rnd = || {
        s = (s * 16807.0) % 2147483647.0;
        s / 2147483647.0
    };
    for oct in [scale as usize, scale as usize * 2, scale as usize * 4] {
        let w = oct + 1;
        let cells: Vec<f32> = (0..w * w).map(|_| rnd() as f32).collect();
        let (o, sc) = (oct as f64, scale as f64);
        for y in 0..n {
            for x in 0..n {
                let fx = (x as f64 / n as f64) * o;
                let fy = (y as f64 / n as f64) * o;
                let (ix, iy) = (fx as usize, fy as usize);
                let (tx, ty) = (fx - ix as f64, fy - iy as f64);
                let c = |i: usize| cells[i] as f64;
                let (a, b) = (c(iy * w + ix), c(iy * w + ix + 1));
                let (cc, d) = (c((iy + 1) * w + ix), c((iy + 1) * w + ix + 1));
                let v = ((a + (b - a) * tx) * (1.0 - ty) + (cc + (d - cc) * tx) * ty) / o * sc;
                g[y * n + x] = (g[y * n + x] as f64 + v) as f32;
            }
        }
    }
    let mx = g.iter().cloned().fold(f32::NEG_INFINITY, f32::max) as f64;
    let mn = g.iter().cloned().fold(f32::INFINITY, f32::min) as f64;
    g.iter().map(|&v| ((v as f64 - mn) / (mx - mn)) as f32).collect()
}

/// Uint8Array element store: ToUint8 (truncate, wrap mod 256, NaN/inf -> 0).
fn u8_store(v: f64) -> u8 {
    if v.is_finite() { (v.trunc() as i64).rem_euclid(256) as u8 } else { 0 }
}

/// V8's Math.hypot (scaled, Kahan-compensated).
fn hypot3(a: f64, b: f64, c: f64) -> f64 {
    let v = [a.abs(), b.abs(), c.abs()];
    if v.iter().any(|x| x.is_infinite()) { return f64::INFINITY; }
    if v.iter().any(|x| x.is_nan()) { return f64::NAN; }
    let max = v.iter().cloned().fold(0.0, f64::max);
    if max == 0.0 { return 0.0; }
    let (mut sum, mut comp) = (0.0f64, 0.0f64);
    for x in v {
        let q = x / max;
        let summand = q * q - comp;
        let pre = sum + summand;
        comp = (pre - sum) - summand;
        sum = pre;
    }
    sum.sqrt() * max
}

fn linear_to_srgb(c: f64) -> f64 {
    if c < 0.0031308 { c * 12.92 } else { 1.055 * c.powf(0.41666) - 0.055 }
}

/// Port of the pixel generation in src/textures.js (noiseField + pbrMaterial loops).
/// `rgb` = base colour as 3 linear f32 in 0..1 (exactly what `new THREE.Color(color)` gives).
/// Returns 3 consecutive n*n*4 RGBA8 images: albedo, normal, roughness.
#[wasm_bindgen]
pub fn pbr_maps(n: u32, scale: u32, seed: u32, rgb: &[f32], rough_min: f32, rough_max: f32, bump: f32) -> Vec<u8> {
    let n = n as usize;
    let h = noise_field(n, scale, seed);
    let sz = n * n * 4;
    let mut out = vec![0u8; sz * 3];
    let c: Vec<f64> = rgb.iter().take(3).map(|&v| linear_to_srgb(v as f64)).collect();
    let (rmin, rmax, bump) = (rough_min as f64, rough_max as f64, bump as f64);
    let hv = |i: usize| h[i] as f64;
    for y in 0..n {
        for x in 0..n {
            let i = y * n + x;
            let o = i * 4;
            let v = 0.75 + 0.25 * hv(i);
            for k in 0..3 { out[o + k] = u8_store(c[k] * v * 255.0); }
            out[o + 3] = 255;
            let dx = (hv(y * n + (x + 1) % n) - hv(y * n + (x + n - 1) % n)) * bump;
            let dy = (hv(((y + 1) % n) * n + x) - hv(((y + n - 1) % n) * n + x)) * bump;
            let l = hypot3(dx, dy, 1.0);
            let no = sz + o;
            out[no] = u8_store((-dx / l * 0.5 + 0.5) * 255.0);
            out[no + 1] = u8_store((-dy / l * 0.5 + 0.5) * 255.0);
            out[no + 2] = u8_store((1.0 / l * 0.5 + 0.5) * 255.0);
            out[no + 3] = 255;
            let ro = 2 * sz + o;
            out[ro + 1] = u8_store((rmin + (rmax - rmin) * hv(i)) * 255.0);
            out[ro + 3] = 255;
        }
    }
    out
}
