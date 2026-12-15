#version 450 core
layout(location = 0) in vec2 vUV;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uTex;
layout(location = 0) uniform int uMode; /* 0=extract+down, 1=blurH, 2=blurV */

void main() {
    vec2 texel = 1.0 / vec2(textureSize(uTex, 0));
    if (uMode == 0) {
        vec3 s = texture(uTex, vUV + texel * vec2(-0.5, -0.5)).rgb
               + texture(uTex, vUV + texel * vec2( 0.5, -0.5)).rgb
               + texture(uTex, vUV + texel * vec2(-0.5,  0.5)).rgb
               + texture(uTex, vUV + texel * vec2( 0.5,  0.5)).rgb;
        s *= 0.25;
        float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float knee = max(lum - 0.85, 0.0);
        float w = knee / max(lum, 1e-4);
        oColor = vec4(s * w, 1.0);
    } else {
        const float weights[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
        vec2 dir = (uMode == 1) ? vec2(texel.x * 1.6, 0.0) : vec2(0.0, texel.y * 1.6);
        vec3 sum = texture(uTex, vUV).rgb * weights[0];
        for (int i = 1; i < 5; i++) {
            sum += texture(uTex, vUV + dir * float(i)).rgb * weights[i];
            sum += texture(uTex, vUV - dir * float(i)).rgb * weights[i];
        }
        oColor = vec4(sum, 1.0);
    }
}
