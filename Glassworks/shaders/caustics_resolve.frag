#version 450 core
layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uCausticRaw;

void main() {
    vec2 ts = vec2(1.0 / 1024.0);
    // Gentle 5-tap tent filter to antialias projected caustic triangle boundaries
    vec3 c = texture(uCausticRaw, vUv).rgb * 0.40;
    c += texture(uCausticRaw, vUv + vec2( ts.x,  0.0)).rgb * 0.15;
    c += texture(uCausticRaw, vUv + vec2(-ts.x,  0.0)).rgb * 0.15;
    c += texture(uCausticRaw, vUv + vec2( 0.0,  ts.y)).rgb * 0.15;
    c += texture(uCausticRaw, vUv + vec2( 0.0, -ts.y)).rgb * 0.15;
    oColor = vec4(c, 1.0);
}
