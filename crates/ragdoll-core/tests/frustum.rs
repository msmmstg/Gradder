use ragdoll_core::frustum::frustum_cull;

#[test]
fn matches_recorded_three_frustum() {
    let cases: serde_json::Value =
        serde_json::from_str(include_str!("fixtures/frustum.json")).unwrap();
    let f32s = |v: &serde_json::Value| -> Vec<f32> {
        v.as_array().unwrap().iter().map(|x| x.as_f64().unwrap() as f32).collect()
    };
    let mut n = 0;
    for (i, c) in cases.as_array().unwrap().iter().enumerate() {
        let want: Vec<u8> = c["expected"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as u8).collect();
        assert_eq!(frustum_cull(&f32s(&c["viewProj"]), &f32s(&c["spheres"])), want, "case {i}");
        n += 1;
    }
    println!("{n} cases matched");
}
