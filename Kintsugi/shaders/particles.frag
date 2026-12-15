#version 450 core
layout(location = 0) in vec2 vQuad;
layout(location = 1) in float vDepth;
layout(location = 2) in vec3 vCol;
layout(location = 3) in float vKind;
layout(location = 4) in float vAlpha;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uDepthTex;

void main() {
    float sceneDist = texelFetch(uDepthTex, ivec2(gl_FragCoord.xy), 0).r;
    if (vDepth <= 0.0 || vDepth >= sceneDist) discard;

    float r = length(vQuad);
    if (r > 1.0) discard;

    float soft = exp(-r * r * mix(4.2, 2.8, vKind));
    float core = smoothstep(0.45, 0.0, r) * 0.5;
    float a = (soft + core * vKind) * 0.65 * vAlpha;
    oColor = vec4(vCol * a, a);
}
