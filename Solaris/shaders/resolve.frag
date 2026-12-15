#version 450 core
in vec2 vUV;
out vec4 fragColor;

uniform sampler2D uTex0; // scene sharp color
uniform sampler2D uTex1; // scene vol (rgb) + depth (a)
uniform vec2 uRes;

/* Edge-preserving 5x5 bilateral resolve on volumetric light buffer only */
void main() {
    vec2 px = 1.0 / uRes;
    vec4 center = texture(uTex1, vUV);
    float dc = center.a;

    vec3 vsum = vec3(0.0);
    float wsum = 0.0;
    for (int y = -2; y <= 2; y++) {
        for (int x = -2; x <= 2; x++) {
            vec2 off = vec2(float(x), float(y)) * px;
            vec4 s = texture(uTex1, vUV + off);
            float spatial = exp(-float(x * x + y * y) * 0.28);
            float depthDiff = abs(s.a - dc);
            float range = exp(-depthDiff * depthDiff * 1400.0);
            float w = spatial * range;
            vsum += s.rgb * w;
            wsum += w;
        }
    }

    vec3 vol = vsum / max(wsum, 0.0001);
    vec3 sharp = texture(uTex0, vUV).rgb;
    fragColor = vec4(sharp + vol, 1.0);
}
