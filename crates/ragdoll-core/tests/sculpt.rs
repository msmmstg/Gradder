use ragdoll_core::sculpt::sculpt_apply;
use serde_json::Value;

fn f32s(v: &Value) -> Vec<f32> {
    v.as_array().unwrap().iter().map(|x| x.as_f64().unwrap() as f32).collect()
}

#[test]
fn matches_js_recording() {
    let fixture: Value = serde_json::from_str(include_str!("fixtures/sculpt.json")).unwrap();
    for case in fixture.as_array().unwrap() {
        let indices: Vec<u32> = case["indices"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as u32).collect();
        let got = sculpt_apply(&f32s(&case["positions_in"]), &indices, &f32s(&case["brushes"]));
        let want = f32s(&case["expected"]);
        assert_eq!(got.len(), want.len());
        let err = got.iter().zip(&want).map(|(a, b)| (a - b).abs()).fold(0.0f32, f32::max);
        println!("{}: max error {err:e}", case["name"]);
        assert!(err < 1e-4, "{}: max error {err}", case["name"]);
    }
}
