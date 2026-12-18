use naga::{back::wgsl, front::glsl, valid::*, ShaderStage};
fn main() {
    let s = std::io::read_to_string(std::io::stdin()).unwrap();
    let m = glsl::Frontend::default()
        .parse(
            &glsl::Options::from(if s.contains("local_size_x") {
                ShaderStage::Compute
            } else {
                ShaderStage::Fragment
            }),
            &s,
        )
        .unwrap_or_else(|e| panic!("{}", e.emit_to_string(&s)));
    let mut v = Validator::new(
        ValidationFlags::all() - ValidationFlags::CONTROL_FLOW_UNIFORMITY,
        Capabilities::empty(),
    );
    let info = v
        .validate(&m)
        .unwrap_or_else(|e| panic!("{}", e.emit_to_string(&s)));
    println!(
        "{}",
        wgsl::write_string(&m, &info, wgsl::WriterFlags::empty()).unwrap()
    );
}
