use ragdoll_core::occlusion::occlusion_cull;
use serde_json::Value;

fn f32s(v: &Value) -> Vec<f32> {
    v.as_array().unwrap().iter().map(|x| x.as_f64().unwrap() as f32).collect()
}

#[test]
fn matches_js_recording() {
    let scenes: Value = serde_json::from_str(include_str!("fixtures/occlusion.json")).unwrap();
    let scenes = scenes.as_array().unwrap();
    let mut bad = 0;
    for s in scenes {
        let got = occlusion_cull(
            &f32s(&s["view"]), &f32s(&s["proj"]),
            s["width"].as_u64().unwrap() as u32, s["height"].as_u64().unwrap() as u32,
            &f32s(&s["spheres"]), s["occluderRadius"].as_f64().unwrap() as f32,
        );
        let want: Vec<u8> = s["expected"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as u8).collect();
        if got != want { bad += 1; }
    }
    assert_eq!(bad, 0, "{bad}/{} scenes differ", scenes.len());
}
