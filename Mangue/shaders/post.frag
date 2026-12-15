#version 450 core
in vec2 vUV;
layout(location = 0) out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform sampler2D uVolTex;
uniform sampler2D uBloomTex;
uniform vec2 uRes;
uniform float uTime;
uniform int uFrame;
uniform float uFocusDist;
uniform float uCocScale;

float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

float sdGlyph(vec2 p, int idx) {
    float d = 1e5;
    if (idx == 0) {
        d = min(d, sdSeg(p, vec2(-0.34, -0.50), vec2(-0.34,  0.50)));
        d = min(d, sdSeg(p, vec2(-0.34,  0.50), vec2( 0.00, -0.06)));
        d = min(d, sdSeg(p, vec2( 0.00, -0.06), vec2( 0.34,  0.50)));
        d = min(d, sdSeg(p, vec2( 0.34,  0.50), vec2( 0.34, -0.50)));
    } else if (idx == 1) {
        d = min(d, sdSeg(p, vec2(-0.33, -0.50), vec2( 0.00,  0.50)));
        d = min(d, sdSeg(p, vec2( 0.33, -0.50), vec2( 0.00,  0.50)));
        d = min(d, sdSeg(p, vec2(-0.19, -0.12), vec2( 0.19, -0.12)));
    } else if (idx == 2) {
        d = min(d, sdSeg(p, vec2(-0.30, -0.50), vec2(-0.30,  0.50)));
        d = min(d, sdSeg(p, vec2(-0.30,  0.50), vec2( 0.30, -0.50)));
        d = min(d, sdSeg(p, vec2( 0.30, -0.50), vec2( 0.30,  0.50)));
    } else if (idx == 3) {
        vec2 ep = vec2(p.x / 0.34, p.y / 0.50);
        float ang = atan(ep.y, ep.x);
        float dRing = abs(length(ep) - 1.0) * 0.39;
        if (ang > -0.08 && ang < 0.72) {
            vec2 e1 = vec2(0.34 * cos(0.72), 0.50 * sin(0.72));
            vec2 e2 = vec2(0.34 * cos(-0.08), 0.50 * sin(-0.08));
            dRing = min(length(p - e1), length(p - e2));
        }
        d = min(dRing, sdSeg(p, vec2(0.06, -0.03), vec2(0.34, -0.03)));
        d = min(d, sdSeg(p, vec2(0.34, -0.03), vec2(0.34, -0.35)));
    } else if (idx == 4) {
        d = min(d, sdSeg(p, vec2(-0.31,  0.50), vec2(-0.31, -0.18)));
        d = min(d, sdSeg(p, vec2( 0.31,  0.50), vec2( 0.31, -0.18)));
        vec2 bp = p - vec2(0.0, -0.18);
        if (bp.y <= 0.0) d = min(d, abs(length(bp) - 0.31));
        else d = min(d, min(length(bp - vec2(-0.31, 0.0)), length(bp - vec2(0.31, 0.0))));
    } else {
        d = min(d, sdSeg(p, vec2(-0.29, -0.50), vec2(-0.29,  0.50)));
        d = min(d, sdSeg(p, vec2(-0.29,  0.50), vec2( 0.28,  0.50)));
        d = min(d, sdSeg(p, vec2(-0.29,  0.02), vec2( 0.20,  0.02)));
        d = min(d, sdSeg(p, vec2(-0.29, -0.50), vec2( 0.29, -0.50)));
    }
    return d - 0.042;
}

float sdMangueTitle(vec2 uv, vec2 res) {
    float asp = res.x / res.y;
    vec2 p = (uv - vec2(0.5, 0.72)) * vec2(asp, 1.0);
    p /= 0.052;
    float spacing = 1.32;
    float d = 1e5;
    for (int i = 0; i < 6; ++i) {
        float xOff = (float(i) - 2.5) * spacing;
        d = min(d, sdGlyph(p - vec2(xOff, 0.0), i));
    }
    return d * 0.052;
}

vec3 tonemapFilmic(vec3 x) {
    x = max(x, vec3(0.0)) * 1.08;
    float lum = dot(x, vec3(0.2126, 0.7152, 0.0722));
    x = mix(x, vec3(lum), smoothstep(0.95, 4.5, lum) * 0.45);
    vec3 c = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}

void main() {
    if (uFrame <= 0 || uFrame >= 4319) {
        fragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec4 base = texture(uSceneTex, vUV);
    vec3 hdr = base.rgb;

    /* 16-tap golden-angle Poisson spiral bokeh DoF (zero ring/daisy dot artifacts!) */
    if (uCocScale > 0.0005) {
        float cDepth = base.a;
        float cocCenter = clamp(abs(cDepth - uFocusDist) / max(cDepth, 0.5) * uCocScale, 0.0, 0.011);
        if (cocCenter > 0.0007) {
            vec3 acc = hdr;
            float wSum = 1.0;
            float rot = 6.28318 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            float asp = uRes.y / uRes.x;
            for (int i = 0; i < 16; ++i) {
                float fi = float(i) + 0.5;
                float r = sqrt(fi / 16.0) * cocCenter;
                float a = fi * 2.3999632 + rot;
                vec2 off = vec2(cos(a) * asp, sin(a)) * r;
                vec4 s = texture(uSceneTex, vUV + off);
                float sCoc = clamp(abs(s.a - uFocusDist) / max(s.a, 0.5) * uCocScale, 0.0, 0.011);
                float w = (s.a >= cDepth - 0.15) ? 1.0 : smoothstep(0.0, cocCenter, sCoc);
                /* Clamp extreme point peaks in bokeh to avoid sparkling rings */
                acc += min(s.rgb, vec3(3.5)) * w;
                wSum += w;
            }
            hdr = acc / wSum;
        }
    }

    vec4 vol = texture(uVolTex, vUV);
    hdr = hdr * vol.a + vol.rgb;

    vec3 bloom = texture(uBloomTex, vUV).rgb;
    hdr += bloom * 0.25;

    vec3 col = tonemapFilmic(hdr);

    vec2 q = vUV - 0.5;
    float vig = 1.0 - dot(q, q) * 0.34;
    col *= clamp(vig, 0.65, 1.0);

    float titleAlpha = smoothstep(59.2, 61.5, uTime) * (1.0 - smoothstep(67.2, 69.5, uTime));
    if (titleAlpha > 0.001) {
        float td = sdMangueTitle(vUV, uRes);
        float aa = fwidth(td) * 1.1 + 0.0007;
        float fill = 1.0 - smoothstep(-aa, aa, td);
        float glow = exp(-max(td, 0.0) * 75.0) * 0.18;
        col = mix(col, col * 0.78, glow * titleAlpha);
        col = mix(col, vec3(0.93, 0.89, 0.82), fill * 0.90 * titleAlpha);
    }

    float fadeIn = smoothstep(0.0, 48.0, float(uFrame));
    float fadeOut = 1.0 - smoothstep(4240.0, 4319.0, float(uFrame));
    float masterFade = fadeIn * fadeOut;
    col *= masterFade;

    float grain = fract(sin(dot(gl_FragCoord.xy + float(uFrame) * 1.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    col += grain * (1.2 / 255.0) * masterFade;

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
