use ragdoll_core::textures::pbr_maps;
use serde_json::Value;

fn fnv(a: &[u8]) -> u32 {
    a.iter().fold(0x811c9dc5u32, |h, &b| (h ^ b as u32).wrapping_mul(0x01000193))
}

#[test]
fn matches_js_recording() {
    let fx: Value = serde_json::from_str(include_str!("fixtures/textures.json")).unwrap();
    for case in fx.as_array().unwrap() {
        let f = |k: &str| case[k].as_f64().unwrap();
        let arr = |k: &str| case[k].as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect::<Vec<_>>();
        let (n, rgb, rough) = (f("n") as u32, arr("rgb"), arr("rough"));
        let rgb: Vec<f32> = rgb.iter().map(|&v| v as f32).collect();
        let out = pbr_maps(n, f("scale") as u32, f("seed") as u32, &rgb, rough[0] as f32, rough[1] as f32, f("bump") as f32);
        let sz = (n * n * 4) as usize;
        let idx = arr("sample_idx");
        for k in 0..3 {
            let img = &out[k * sz..(k + 1) * sz];
            let want = case["hashes"][k].as_u64().unwrap() as u32;
            let mut maxd = 0i32;
            let mut diffs = 0;
            for (j, &i) in idx.iter().enumerate() {
                let w = case["samples"][k][j].as_i64().unwrap() as i32;
                let d = (img[i as usize] as i32 - w).abs();
                if d > 0 { diffs += 1; }
                maxd = maxd.max(d);
            }
            println!("{} img{} hash {:08x} want {:08x} sample diffs {} max {}", case["name"], k, fnv(img), want, diffs, maxd);
            assert_eq!(fnv(img), want, "{} image {}", case["name"], k);
        }
    }
}
