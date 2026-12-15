#version 450 core
in vec2 vUV;
layout(location = 0) out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uDir;     /* (1/W, 0) or (0, 1/H) */
uniform int uExtract;  /* 1 = bright-pass extract for bloom, 0 = Gaussian blur */

void main() {
    if (uExtract == 1) {
        /* 4-tap box downsample + soft HDR knee bright-pass */
        vec2 o = uDir * 0.75;
        vec3 c = 0.25 * (
            texture(uTex, vUV + vec2(-o.x, -o.y)).rgb +
            texture(uTex, vUV + vec2( o.x, -o.y)).rgb +
            texture(uTex, vUV + vec2(-o.x,  o.y)).rgb +
            texture(uTex, vUV + vec2( o.x,  o.y)).rgb
        );
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float thresh = 0.85;
        float knee = 0.55;
        float rq = clamp(lum - thresh + knee, 0.0, 2.0 * knee);
        rq = (rq * rq) / (4.0 * knee + 1e-5);
        float weight = max(rq, lum - thresh) / max(lum, 1e-5);
        fragColor = vec4(c * weight, 1.0);
        return;
    }

    /* 9-tap separable Gaussian blur */
    const float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
    vec4 res = texture(uTex, vUV) * w[0];
    for (int i = 1; i < 5; ++i) {
        vec2 off = uDir * (float(i) * 1.35);
        res += texture(uTex, vUV + off) * w[i];
        res += texture(uTex, vUV - off) * w[i];
    }
    fragColor = res;
}
