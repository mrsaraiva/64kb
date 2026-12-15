#version 450 core
in vec2 vUV;
out vec4 fragColor;

uniform sampler2D uTex0; // HDR composite
uniform sampler2D uTex1; // Bloom
uniform vec2 uRes;
uniform float uTime;
uniform int uFrame;
uniform float uFlipY;

float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r);
}

/* Crisp geometric architectural SDF glyphs for "SOLARIS" */
float sdGlyph(vec2 p, int ch) {
    float d = 1e5;
    if (ch == 0) { // S (chamfered Swiss architectural S)
        d = min(d, sdSeg(p, vec2(-0.18, 0.48), vec2(0.18, 0.48)));
        d = min(d, sdSeg(p, vec2(-0.18, 0.48), vec2(-0.28, 0.36)));
        d = min(d, sdSeg(p, vec2(-0.28, 0.36), vec2(-0.28, 0.12)));
        d = min(d, sdSeg(p, vec2(-0.28, 0.12), vec2(-0.18, 0.02)));
        d = min(d, sdSeg(p, vec2(-0.18, 0.02), vec2(0.18, -0.02)));
        d = min(d, sdSeg(p, vec2(0.18, -0.02), vec2(0.28, -0.12)));
        d = min(d, sdSeg(p, vec2(0.28, -0.12), vec2(0.28, -0.36)));
        d = min(d, sdSeg(p, vec2(0.28, -0.36), vec2(0.18, -0.48)));
        d = min(d, sdSeg(p, vec2(-0.18, -0.48), vec2(0.18, -0.48)));
        d = min(d, sdSeg(p, vec2(-0.28, -0.38), vec2(-0.18, -0.48)));
        d = min(d, sdSeg(p, vec2(0.18, 0.48), vec2(0.28, 0.38)));
    } else if (ch == 1) { // O (architectural stadium ring)
        d = sdRoundBox(p, vec2(0.28, 0.48), 0.18);
    } else if (ch == 2) { // L
        d = min(d, sdSeg(p, vec2(-0.24, 0.48), vec2(-0.24, -0.48)));
        d = min(d, sdSeg(p, vec2(-0.24, -0.48), vec2(0.26, -0.48)));
    } else if (ch == 3) { // A
        d = min(d, sdSeg(p, vec2(-0.28, -0.48), vec2(0.0, 0.48)));
        d = min(d, sdSeg(p, vec2(0.0, 0.48), vec2(0.28, -0.48)));
        d = min(d, sdSeg(p, vec2(-0.17, -0.10), vec2(0.17, -0.10)));
    } else if (ch == 4) { // R
        d = min(d, sdSeg(p, vec2(-0.25, -0.48), vec2(-0.25, 0.48)));
        d = min(d, sdSeg(p, vec2(-0.25, 0.48), vec2(0.14, 0.48)));
        d = min(d, sdSeg(p, vec2(0.14, 0.48), vec2(0.24, 0.36)));
        d = min(d, sdSeg(p, vec2(0.24, 0.36), vec2(0.24, 0.14)));
        d = min(d, sdSeg(p, vec2(0.24, 0.14), vec2(0.14, 0.02)));
        d = min(d, sdSeg(p, vec2(-0.25, 0.02), vec2(0.14, 0.02)));
        d = min(d, sdSeg(p, vec2(0.02, 0.02), vec2(0.26, -0.48)));
    } else if (ch == 5) { // I
        d = sdSeg(p, vec2(0.0, -0.48), vec2(0.0, 0.48));
    }
    return d;
}

float solarisTitle(vec2 puv) {
    vec2 p = (puv - vec2(0.5, 0.56));
    p.x *= uRes.x / uRes.y;
    p /= 0.025;

    const int chars[7] = int[7](0, 1, 2, 3, 4, 5, 0);
    float d = 1e5;
    for (int i = 0; i < 7; i++) {
        d = min(d, sdGlyph(p - vec2((float(i) - 3.0) * 1.42, 0.0), chars[i]));
    }
    float line = sdSeg(p, vec2(-4.5, -0.98), vec2(4.5, -0.98));
    float stroke = smoothstep(0.095, 0.032, d);
    float rule = smoothstep(0.042, 0.014, line) * 0.42;
    return max(stroke, rule);
}

vec3 filmicToneMap(vec3 x) {
    x = max(x, 0.0);
    mat3 mIn = mat3(
        0.8424, 0.0423, 0.0423,
        0.0784, 0.8784, 0.0784,
        0.0792, 0.0792, 0.8792
    );
    x = mIn * x;
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    vec3 tm = clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    return pow(tm, vec3(1.0 / 2.2));
}

void main() {
    vec2 uv = mix(vUV, vec2(vUV.x, 1.0 - vUV.y), uFlipY);

    if (uFrame <= 0 || uFrame >= 4319) {
        fragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec2 cOff = (uv - 0.5) * 0.0012;
    vec3 hdr;
    hdr.r = texture(uTex0, uv + cOff).r;
    hdr.g = texture(uTex0, uv).g;
    hdr.b = texture(uTex0, uv - cOff).b;

    vec3 bloom = texture(uTex1, uv).rgb;
    hdr += bloom * 0.50;

    float expBoost = 1.0 + 0.35 * smoothstep(56.0, 64.0, uTime);
    vec3 col = filmicToneMap(hdr * expBoost);

    vec2 vc = uv - 0.5;
    float vig = 1.0 - dot(vc, vc) * 0.40;
    col *= clamp(vig, 0.64, 1.0);

    float titleAlpha = smoothstep(61.0, 63.0, uTime) * (1.0 - smoothstep(69.2, 71.0, uTime));
    if (titleAlpha > 0.001) {
        float mask = solarisTitle(uv);
        vec3 ink = vec3(0.92, 0.89, 0.83);
        col = mix(col, ink, mask * titleAlpha * 0.88);
    }

    float gr = fract(sin(dot(gl_FragCoord.xy + float(uFrame) * 0.37, vec2(12.9898, 78.233))) * 43758.5453);
    col += (gr - 0.5) * 0.013;

    float fadeIn = smoothstep(0.0, 0.75, uTime);
    float fadeOut = 1.0 - smoothstep(70.75, 71.95, uTime);
    col *= fadeIn * fadeOut;

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
