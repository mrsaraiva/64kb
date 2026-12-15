#version 450 core
#include "common.glsl"

layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uSceneTex;
layout(binding = 1) uniform sampler2D uBloomTex;

uniform float uTime;
uniform int   uFrame;
uniform int   uFlipY;
uniform vec2  uResolution;

float sdSeg2(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

// Smooth architectural uppercase glyph SDF for G, L, A, S, W, O, R, K
float sdGlyph(vec2 p, int ch) {
    float d = 1e5;
    if (ch == 0) { // G
        vec2 q = p * vec2(1.0, 0.61);
        float ring = abs(length(q) - 0.43);
        // Cut upper-right quadrant gap (theta in 0.12..1.05)
        float ang = atan(q.y, q.x);
        if (ang > -0.04 && ang < 0.78) ring = 1e5;
        d = min(d, ring / 0.80);
        d = min(d, sdSeg2(p, vec2(0.06, -0.02), vec2(0.42, -0.02)));
        d = min(d, sdSeg2(p, vec2(0.42, -0.02), vec2(0.42, -0.45)));
    } else if (ch == 1) { // L
        d = min(d, sdSeg2(p, vec2(-0.32, 0.70), vec2(-0.32, -0.70)));
        d = min(d, sdSeg2(p, vec2(-0.32, -0.70), vec2(0.32, -0.70)));
    } else if (ch == 2) { // A
        d = min(d, sdSeg2(p, vec2(-0.40, -0.70), vec2(0.0, 0.70)));
        d = min(d, sdSeg2(p, vec2(0.0, 0.70), vec2(0.40, -0.70)));
        d = min(d, sdSeg2(p, vec2(-0.24, -0.22), vec2(0.24, -0.22)));
    } else if (ch == 3) { // S
        const vec2 pts[9] = vec2[9](
            vec2( 0.30,  0.52),
            vec2( 0.12,  0.70),
            vec2(-0.18,  0.68),
            vec2(-0.32,  0.42),
            vec2(-0.16,  0.12),
            vec2( 0.18, -0.08),
            vec2( 0.34, -0.38),
            vec2( 0.18, -0.68),
            vec2(-0.28, -0.58)
        );
        for (int i = 0; i < 8; i++) d = min(d, sdSeg2(p, pts[i], pts[i + 1]));
    } else if (ch == 4) { // W
        d = min(d, sdSeg2(p, vec2(-0.48,  0.70), vec2(-0.25, -0.70)));
        d = min(d, sdSeg2(p, vec2(-0.25, -0.70), vec2( 0.00,  0.26)));
        d = min(d, sdSeg2(p, vec2( 0.00,  0.26), vec2( 0.25, -0.70)));
        d = min(d, sdSeg2(p, vec2( 0.25, -0.70), vec2( 0.48,  0.70)));
    } else if (ch == 5) { // O
        vec2 q = p * vec2(1.0, 0.61);
        d = abs(length(q) - 0.43) / 0.80;
    } else if (ch == 6) { // R
        d = min(d, sdSeg2(p, vec2(-0.34, -0.70), vec2(-0.34, 0.70)));
        d = min(d, sdSeg2(p, vec2(-0.34,  0.70), vec2( 0.04, 0.70)));
        d = min(d, sdSeg2(p, vec2(-0.34,  0.00), vec2( 0.04, 0.00)));
        vec2 b = p - vec2(0.04, 0.35);
        float arc = (b.x >= 0.0) ? abs(length(b) - 0.35) : 1e5;
        d = min(d, arc);
        d = min(d, sdSeg2(p, vec2(0.02, 0.00), vec2(0.38, -0.70)));
    } else { // K
        d = min(d, sdSeg2(p, vec2(-0.34, -0.70), vec2(-0.34, 0.70)));
        d = min(d, sdSeg2(p, vec2(-0.34, -0.06), vec2( 0.36, 0.70)));
        d = min(d, sdSeg2(p, vec2(-0.10,  0.20), vec2( 0.38,-0.70)));
    }
    return d;
}

float sdTitleGlassworks(vec2 uvCentered) {
    // Word: G L A S S W O R K S -> codes 0,1,2,3,3,4,5,6,7,3
    const int word[10] = int[10](0, 1, 2, 3, 3, 4, 5, 6, 7, 3);
    float scale = 0.028; // letter height ~ 0.04 units in normalized height
    float spacing = 1.42;
    vec2 p = uvCentered / scale;
    float d = 1e5;
    for (int i = 0; i < 10; i++) {
        float cx = (float(i) - 4.5) * spacing;
        if (abs(p.x - cx) < 0.85 && abs(p.y) < 1.0) {
            d = min(d, sdGlyph(p - vec2(cx, 0.0), word[i]));
        }
    }
    return d * scale;
}

void main() {
    if (uFrame <= 0 || uFrame >= 4319) {
        oColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec2 uv = vUv;
    if (uFlipY != 0) uv.y = 1.0 - uv.y;

    float t = uTime;
    // Match scene camera focus distance & aperture for coherent DOF bokeh
    vec3 ro4 = vec3(0.74, 0.44, 1.44);
    vec3 ta4 = vec3(-0.16, 0.29, 0.04);
    float focusDist = mix(1.65, length(ta4 - ro4), qstep(45.0, 62.0, t));
    float aperture  = mix(0.22, 1.25, qstep(52.0, 62.0, t));

    vec4 centerSample = texture(uSceneTex, uv);
    float centerDepth = centerSample.a;
    float centerCoc = clamp(abs(centerDepth - focusDist) / max(centerDepth, 0.25) * aperture * 0.026, 0.0, 0.024);

    // 24-tap Vogel disc bokeh gather
    vec3 dofSum = centerSample.rgb;
    float wSum = 1.0;
    float aspect = uResolution.x / uResolution.y;

    if (centerCoc > 0.0008) {
        for (int i = 0; i < 24; i++) {
            float fi = float(i);
            float r = sqrt((fi + 0.5) / 24.0);
            float ang = fi * 2.3999632;
            vec2 dir = vec2(cos(ang) / aspect, sin(ang));
            vec2 suv = clamp(uv + dir * (r * centerCoc), vec2(0.001), vec2(0.999));
            vec4 s = texture(uSceneTex, suv);
            float sCoc = clamp(abs(s.a - focusDist) / max(s.a, 0.25) * aperture * 0.026, 0.0, 0.024);
            // Weight avoids foreground sharp halo bleeding while letting bright far highlights bloom cleanly
            float w = (s.a >= centerDepth - 0.08) ? 1.0 : smoothstep(0.0, centerCoc, sCoc);
            // Subtle optical bokeh bright-highlight preservation
            float lumaBoost = 1.0 + 0.35 * smoothstep(1.5, 4.0, dot(s.rgb, vec3(0.3, 0.6, 0.1)));
            dofSum += s.rgb * (w * lumaBoost);
            wSum += w * lumaBoost;
        }
    }
    vec3 hdr = dofSum / wSum;

    // Add soft physical bloom
    vec3 bloom = texture(uBloomTex, uv).rgb;
    hdr += bloom * 0.30;

    // Gentle optical exposure across acts
    float exposure = mix(1.05, 1.25, qstep(30.0, 42.0, t));
    hdr *= exposure;

    // ACES Filmic tone mapping
    vec3 col = (hdr * (2.51 * hdr + 0.03)) / (hdr * (2.43 * hdr + 0.59) + 0.14);
    col = clamp(col, 0.0, 1.0);

    // sRGB gamma curve
    col = pow(col, vec3(1.0 / 2.2));

    // Subtle dark-workshop optical vignette
    vec2 vigUv = uv * 2.0 - 1.0;
    float vig = 1.0 - 0.24 * dot(vigUv * vec2(0.85, 1.0), vigUv * vec2(0.85, 1.0));
    col *= clamp(vig, 0.45, 1.0);

    // Minimalist "GLASSWORKS" title in Act IV positioned in quiet upper-left negative space
    float titleAlpha = qstep(58.5, 61.5, t) * (1.0 - qstep(67.2, 70.2, t));
    if (titleAlpha > 0.002) {
        vec2 tPos = (uv - vec2(0.26, 0.72)) * vec2(aspect, 1.0);
        float dTitle = sdTitleGlassworks(tPos);
        float px = 1.5 / uResolution.y;
        float stroke = 0.0021;
        float fill = 1.0 - smoothstep(stroke - px, stroke + px, dTitle);
        float halo = exp(-max(dTitle, 0.0) * 140.0) * 0.14;
        vec3 titleCol = vec3(0.94, 0.92, 0.88);
        col = mix(col, titleCol, clamp((fill * 0.92 + halo) * titleAlpha, 0.0, 1.0));
    }

    // Master fade-in (frames 1..75) and fade-out (frames 4180..4318)
    float fadeIn = qstep(0.0, 1.25, t);
    float fadeOut = 1.0 - qstep(69.7, 71.96, t);
    col *= (fadeIn * fadeOut);

    // Imperceptible deterministic film grain to eliminate 8-bit gradient banding
    float grain = (hash12(uv * uResolution + fract(t * 60.0) * 17.3) - 0.5) * (1.2 / 255.0);
    col = clamp(col + grain * fadeIn * fadeOut, 0.0, 1.0);

    oColor = vec4(col, 1.0);
}
