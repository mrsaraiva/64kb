#version 450 core
layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uSrc;

uniform int   uMode; // 0 = bright-pass downsample, 1 = H blur, 2 = V blur
uniform vec2  uTexelSize;

void main() {
    if (uMode == 0) {
        // Soft threshold bright-pass on HDR scene buffer
        vec3 c = texture(uSrc, vUv).rgb;
        c += texture(uSrc, vUv + vec2( uTexelSize.x,  uTexelSize.y)).rgb;
        c += texture(uSrc, vUv + vec2(-uTexelSize.x,  uTexelSize.y)).rgb;
        c += texture(uSrc, vUv + vec2( uTexelSize.x, -uTexelSize.y)).rgb;
        c += texture(uSrc, vUv + vec2(-uTexelSize.x, -uTexelSize.y)).rgb;
        c *= 0.2;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float soft = max(lum - 0.85, 0.0) / max(lum, 1e-4);
        oColor = vec4(c * soft, 1.0);
        return;
    }

    // 9-tap separable Gaussian blur
    const float w[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
    vec2 dir = (uMode == 1) ? vec2(uTexelSize.x * 2.2, 0.0) : vec2(0.0, uTexelSize.y * 2.2);
    vec3 sum = texture(uSrc, vUv).rgb * w[0];
    for (int i = 1; i < 5; i++) {
        vec2 off = dir * float(i);
        sum += (texture(uSrc, vUv + off).rgb + texture(uSrc, vUv - off).rgb) * w[i];
    }
    oColor = vec4(sum, 1.0);
}
