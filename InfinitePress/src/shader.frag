#version 450 core

layout(location = 0) out vec4 fragColor;
uniform int uFrame;
uniform vec2 uRes;

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;

// Calibrated archival cotton paper & spot-ink palette
const vec3 C_PAPER = vec3(0.945, 0.920, 0.868);
const vec3 C_INK   = vec3(0.078, 0.074, 0.070);
const vec3 C_RED   = vec3(0.845, 0.175, 0.130);
const vec3 C_BLUE  = vec3(0.088, 0.310, 0.645);
const vec3 C_YEL   = vec3(0.950, 0.785, 0.095);
const vec3 C_RULE  = vec3(0.555, 0.525, 0.480);

// Swiss Grotesque glyph IDs
#define G_0   0
#define G_1   1
#define G_2   2
#define G_3   3
#define G_4   4
#define G_5   5
#define G_6   6
#define G_7   7
#define G_8   8
#define G_9   9
#define G_A  10
#define G_B  11
#define G_C  12
#define G_D  13
#define G_E  14
#define G_F  15
#define G_G  16
#define G_H  17
#define G_I  18
#define G_K  19
#define G_L  20
#define G_M  21
#define G_N  22
#define G_O  23
#define G_P  24
#define G_R  25
#define G_S  26
#define G_T  27
#define G_U  28
#define G_V  29
#define G_W  30
#define G_Y  31
#define G_Z  32
#define G_SP 33
#define G_MD 34
#define G_SL 35
#define G_DT 36
#define G_HY 37

const int TEXT_BUF[104] = int[104](
    G_I, G_N, G_F, G_I, G_N, G_I, G_T, G_E,
    G_P, G_R, G_E, G_S, G_S,
    G_M, G_U, G_S, G_I, G_C, G_A, G_SP, G_V, G_I, G_V, G_A,
    G_T, G_O, G_N, G_H, G_A, G_L, G_L, G_E, G_SP, G_Z, G_U, G_R, G_I, G_C, G_H,
    G_I, G_N, G_F, G_I, G_N, G_I, G_T, G_E, G_SP,
    G_P, G_R, G_E, G_S, G_S, G_SP, G_MD, G_SP,
    G_6, G_4, G_K, G_B, G_SP, G_MD, G_SP,
    G_Z, G_U, G_R, G_I, G_C, G_H, G_SP, G_SL, G_SP,
    G_1, G_9, G_5, G_8,
    G_6, G_4, G_K, G_B,
    G_1, G_9, G_5, G_8,
    G_1, G_2, G_HY, G_C, G_O, G_L, G_SP, G_G, G_R, G_I, G_D, G_SP, G_MD, G_SP, G_Z, G_U, G_R, G_I, G_C, G_H
);

float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float crispOut(float t) {
    t = clamp(t, 0.0, 1.0);
    float u = 1.0 - t;
    return 1.0 - u * u * u * u;
}

float snapEase(float t) {
    t = clamp(t, 0.0, 1.0);
    if (t <= 0.0) return 0.0;
    if (t >= 1.0) return 1.0;
    return 1.0 - exp(-8.5 * t) * cos(11.0 * t);
}

float beatRamp(float beat, float b0, float dur) {
    return clamp((beat - b0) / max(dur, 1e-4), 0.0, 1.0);
}

vec2 rot2(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
}

float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdFlatSeg(vec2 p, vec2 a, vec2 b, float hw) {
    vec2 ba = b - a;
    float l = length(ba);
    vec2 dir = ba / max(l, 1e-6);
    vec2 q = p - 0.5 * (a + b);
    q = vec2(dot(q, dir), dot(q, vec2(-dir.y, dir.x)));
    return sdBox(q, vec2(0.5 * l, hw));
}

float sdArcFlat(vec2 p, vec2 c, float rad, float a0, float a1, float hw) {
    vec2 q = p - c;
    float mid = 0.5 * (a0 + a1);
    float halfA = 0.5 * abs(a1 - a0);
    vec2 cs = vec2(cos(mid), sin(mid));
    q = vec2(dot(q, cs), abs(dot(q, vec2(-cs.y, cs.x))));
    float ca = cos(halfA), sa = sin(halfA);
    vec2 q2 = vec2(q.x * ca + q.y * sa, -q.x * sa + q.y * ca);
    if (q2.y <= 0.0) {
        return max(abs(length(q) - rad) - hw, q2.y);
    }
    return length(vec2(max(abs(q2.x - rad) - hw, 0.0), q2.y));
}

// Exact seamless quad/triangle SDF via winding number (zero internal seams!)
float sdPoly4(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
    vec2 v[4] = vec2[4](a, b, c, d);
    float d2 = dot(p - v[0], p - v[0]);
    float s = 1.0;
    for (int i = 0, j = 3; i < 4; j = i, i++) {
        vec2 e = v[j] - v[i];
        vec2 w = p - v[i];
        vec2 bp = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
        d2 = min(d2, dot(bp, bp));
        bvec3 cond = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
        if (all(cond) || all(not(cond))) s = -s;
    }
    return s * sqrt(d2);
}

float sdPoly3(vec2 p, vec2 a, vec2 b, vec2 c) {
    return sdPoly4(p, a, b, c, c);
}

float glyphAdv(int ch) {
    if (ch == G_I) return 0.28;
    if (ch == G_SP) return 0.34;
    if (ch == G_MD || ch == G_DT) return 0.28;
    if (ch == G_SL) return 0.42;
    if (ch == G_HY) return 0.44;
    if (ch == G_1) return 0.48;
    if (ch == G_L || ch == G_F || ch == G_E || ch == G_T) return 0.56;
    if (ch == G_M || ch == G_W) return 0.80;
    if (ch == G_O || ch == G_C || ch == G_G || ch == G_D) return 0.66;
    if (ch == G_A || ch == G_V || ch == G_N || ch == G_H || ch == G_K || ch == G_R || ch == G_U) return 0.64;
    return 0.60;
}

float sdGlyph6(vec2 p, float hw) {
    float d = abs(length(p - vec2(0.0, -0.140)) - 0.198) - hw;
    d = min(d, sdBox(p - vec2(-0.198, -0.040), vec2(hw, 0.105)));
    d = min(d, sdArcFlat(p, vec2(0.080, 0.060), 0.278, 0.38 * PI, PI, hw));
    return d;
}

float sdGlyph(vec2 p, int ch) {
    const float hw = 0.082;
    const float T  = 0.338;
    const float B  = -0.338;
    float d = 1e4;

    if (ch == G_SP) return 1e4;
    if (ch == G_MD) return length(p) - 0.092;
    if (ch == G_DT) return length(p - vec2(0.0, -0.335)) - 0.090;
    if (ch == G_HY) return sdBox(p, vec2(0.15, hw * 0.86));
    if (ch == G_SL) return max(sdFlatSeg(p, vec2(-0.14, -0.44), vec2(0.14, 0.44), hw * 0.82), abs(p.y) - 0.42);

    if (ch == G_0) {
        d = min(sdArcFlat(p, vec2(0.0, 0.155), 0.183, 0.0, PI, hw),
                sdArcFlat(p, vec2(0.0, -0.155), 0.183, PI, TAU, hw));
        d = min(d, sdBox(p - vec2(-0.183, 0.0), vec2(hw, 0.160)));
        d = min(d, sdBox(p - vec2(0.183, 0.0), vec2(hw, 0.160)));
    } else if (ch == G_O) {
        d = min(sdArcFlat(p, vec2(0.0, 0.140), 0.198, 0.0, PI, hw),
                sdArcFlat(p, vec2(0.0, -0.140), 0.198, PI, TAU, hw));
        d = min(d, sdBox(p - vec2(-0.198, 0.0), vec2(hw, 0.145)));
        d = min(d, sdBox(p - vec2(0.198, 0.0), vec2(hw, 0.145)));
    } else if (ch == G_1) {
        d = sdBox(p - vec2(0.055, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.055, T + 0.004), vec2(0.110, hw * 0.92)));
    } else if (ch == G_2) {
        d = sdArcFlat(p, vec2(0.0, 0.165), 0.173, -0.12 * PI, 1.02 * PI, hw);
        d = min(d, sdFlatSeg(p, vec2(0.148, 0.075), vec2(-0.165, B), hw));
        d = min(d, sdBox(p - vec2(0.01, B), vec2(0.225, hw)));
    } else if (ch == G_3) {
        d = sdArcFlat(p, vec2(-0.01, 0.172), 0.166, -0.50 * PI, 0.96 * PI, hw);
        d = min(d, sdArcFlat(p, vec2(-0.01, -0.170), 0.168, -0.96 * PI, 0.50 * PI, hw));
        d = min(d, sdBox(p - vec2(-0.055, 0.002), vec2(0.075, hw * 0.90)));
    } else if (ch == G_4) {
        d = sdBox(p - vec2(0.105, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.005, -0.11), vec2(0.245, hw)));
        d = min(d, sdFlatSeg(p, vec2(0.105, 0.36), vec2(-0.185, -0.11), hw));
    } else if (ch == G_5) {
        d = sdBox(p - vec2(0.015, T), vec2(0.210, hw));
        d = min(d, sdBox(p - vec2(-0.145, 0.18), vec2(hw, 0.215)));
        d = min(d, sdArcFlat(p, vec2(0.0, -0.140), 0.198, -0.92 * PI, 0.65 * PI, hw));
        d = min(d, sdFlatSeg(p, vec2(-0.145, 0.02), vec2(-0.01, 0.058), hw * 0.95));
    } else if (ch == G_6) {
        d = sdGlyph6(p, hw);
    } else if (ch == G_7) {
        d = sdBox(p - vec2(0.0, T), vec2(0.235, hw));
        d = min(d, sdFlatSeg(p, vec2(0.165, 0.34), vec2(-0.075, -0.44), hw));
    } else if (ch == G_8) {
        d = min(abs(length(p - vec2(0.0, 0.166)) - 0.172) - hw,
                abs(length(p - vec2(0.0, -0.156)) - 0.182) - hw);
    } else if (ch == G_9) {
        d = sdGlyph6(-p, hw);
    } else if (ch == G_A) {
        d = min(sdFlatSeg(p, vec2(-0.225, -0.44), vec2(-0.028, 0.44), hw),
                sdFlatSeg(p, vec2(0.225, -0.44), vec2(0.028, 0.44), hw));
        d = min(d, sdBox(p - vec2(0.0, T), vec2(0.075, hw)));
        d = min(d, sdBox(p - vec2(0.0, -0.115), vec2(0.145, hw * 0.92)));
    } else if (ch == G_B) {
        d = sdBox(p - vec2(-0.16, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.04, T), vec2(0.115, hw)));
        d = min(d, sdBox(p - vec2(-0.04, 0.015), vec2(0.125, hw * 0.94)));
        d = min(d, sdBox(p - vec2(-0.04, B), vec2(0.135, hw)));
        d = min(d, sdArcFlat(p, vec2(0.055, 0.176), 0.162, -0.5 * PI, 0.5 * PI, hw));
        d = min(d, sdArcFlat(p, vec2(0.068, -0.162), 0.176, -0.5 * PI, 0.5 * PI, hw));
    } else if (ch == G_C) {
        d = min(sdArcFlat(p, vec2(0.025, 0.145), 0.193, 0.10 * PI, PI, hw),
                sdArcFlat(p, vec2(0.025, -0.145), 0.193, PI, 1.90 * PI, hw));
        d = min(d, sdBox(p - vec2(-0.168, 0.0), vec2(hw, 0.150)));
    } else if (ch == G_D) {
        d = sdBox(p - vec2(-0.165, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.05, T), vec2(0.11, hw)));
        d = min(d, sdBox(p - vec2(-0.05, B), vec2(0.11, hw)));
        d = min(d, sdArcFlat(p, vec2(0.04, 0.145), 0.193, 0.0, 0.5 * PI, hw));
        d = min(d, sdArcFlat(p, vec2(0.04, -0.145), 0.193, -0.5 * PI, 0.0, hw));
        d = min(d, sdBox(p - vec2(0.233, 0.0), vec2(hw, 0.150)));
    } else if (ch == G_E) {
        d = sdBox(p - vec2(-0.145, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(0.025, T), vec2(0.185, hw)));
        d = min(d, sdBox(p - vec2(0.00, 0.015), vec2(0.160, hw * 0.94)));
        d = min(d, sdBox(p - vec2(0.025, B), vec2(0.185, hw)));
    } else if (ch == G_F) {
        d = sdBox(p - vec2(-0.145, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(0.025, T), vec2(0.185, hw)));
        d = min(d, sdBox(p - vec2(0.00, 0.015), vec2(0.160, hw * 0.94)));
    } else if (ch == G_G) {
        d = min(sdArcFlat(p, vec2(0.025, 0.145), 0.193, 0.12 * PI, PI, hw),
                sdArcFlat(p, vec2(0.025, -0.145), 0.193, PI, 2.0 * PI, hw));
        d = min(d, sdBox(p - vec2(-0.168, 0.0), vec2(hw, 0.150)));
        d = min(d, sdBox(p - vec2(0.218, -0.11), vec2(hw, 0.075)));
        d = min(d, sdBox(p - vec2(0.12, -0.025), vec2(0.115, hw * 0.90)));
    } else if (ch == G_H) {
        d = min(sdBox(p - vec2(-0.185, 0.0), vec2(hw, 0.42)),
                sdBox(p - vec2(0.185, 0.0), vec2(hw, 0.42)));
        d = min(d, sdBox(p - vec2(0.0, 0.015), vec2(0.185, hw * 0.94)));
    } else if (ch == G_I) {
        d = sdBox(p, vec2(hw, 0.42));
    } else if (ch == G_K) {
        d = sdBox(p - vec2(-0.17, 0.0), vec2(hw, 0.42));
        d = min(d, sdFlatSeg(p, vec2(-0.14, -0.05), vec2(0.21, 0.44), hw));
        d = min(d, sdFlatSeg(p, vec2(-0.02, 0.09), vec2(0.22, -0.44), hw));
    } else if (ch == G_L) {
        d = sdBox(p - vec2(-0.145, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(0.025, B), vec2(0.185, hw)));
    } else if (ch == G_M) {
        d = min(sdBox(p - vec2(-0.24, 0.0), vec2(hw, 0.42)),
                sdBox(p - vec2(0.24, 0.0), vec2(hw, 0.42)));
        d = min(d, sdFlatSeg(p, vec2(-0.22, 0.41), vec2(-0.02, -0.26), hw * 0.90));
        d = min(d, sdFlatSeg(p, vec2(0.22, 0.41), vec2(0.02, -0.26), hw * 0.90));
        d = min(d, sdBox(p - vec2(0.0, -0.24), vec2(0.055, hw * 0.85)));
    } else if (ch == G_N) {
        d = min(sdBox(p - vec2(-0.185, 0.0), vec2(hw, 0.42)),
                sdBox(p - vec2(0.185, 0.0), vec2(hw, 0.42)));
        d = min(d, sdFlatSeg(p, vec2(-0.17, 0.41), vec2(0.17, -0.41), hw * 0.92));
    } else if (ch == G_P) {
        d = sdBox(p - vec2(-0.16, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.035, T), vec2(0.125, hw)));
        d = min(d, sdBox(p - vec2(-0.035, -0.005), vec2(0.125, hw * 0.94)));
        d = min(d, sdArcFlat(p, vec2(0.065, 0.166), 0.172, -0.5 * PI, 0.5 * PI, hw));
    } else if (ch == G_R) {
        d = sdBox(p - vec2(-0.16, 0.0), vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(-0.035, T), vec2(0.125, hw)));
        d = min(d, sdBox(p - vec2(-0.035, 0.005), vec2(0.125, hw * 0.94)));
        d = min(d, sdArcFlat(p, vec2(0.065, 0.171), 0.167, -0.5 * PI, 0.5 * PI, hw));
        d = min(d, sdFlatSeg(p, vec2(0.065, 0.005), vec2(0.225, -0.44), hw));
    } else if (ch == G_S) {
        // Refined Akzidenz-Grotesk S-curve with smooth diagonal waist
        d = sdArcFlat(p, vec2(0.008, 0.172), 0.166, 0.14 * PI, 1.38 * PI, hw);
        d = min(d, sdArcFlat(p, vec2(-0.008, -0.172), 0.166, -0.86 * PI, 0.38 * PI, hw));
        d = min(d, sdFlatSeg(p, vec2(-0.060, 0.024), vec2(0.060, -0.024), hw * 0.95));
    } else if (ch == G_T) {
        d = sdBox(p, vec2(hw, 0.42));
        d = min(d, sdBox(p - vec2(0.0, T), vec2(0.235, hw)));
    } else if (ch == G_U) {
        d = sdArcFlat(p, vec2(0.0, -0.140), 0.198, PI, TAU, hw);
        d = min(d, sdBox(p - vec2(-0.198, 0.135), vec2(hw, 0.285)));
        d = min(d, sdBox(p - vec2(0.198, 0.135), vec2(hw, 0.285)));
    } else if (ch == G_V) {
        d = min(sdFlatSeg(p, vec2(-0.215, 0.44), vec2(-0.025, -0.44), hw),
                sdFlatSeg(p, vec2(0.215, 0.44), vec2(0.025, -0.44), hw));
        d = min(d, sdBox(p - vec2(0.0, B), vec2(0.065, hw)));
    } else if (ch == G_W) {
        d = min(sdFlatSeg(p, vec2(-0.295, 0.44), vec2(-0.155, -0.44), hw * 0.88),
                sdFlatSeg(p, vec2(-0.155, -0.44), vec2(0.0, 0.18), hw * 0.88));
        d = min(d, sdFlatSeg(p, vec2(0.0, 0.18), vec2(0.155, -0.44), hw * 0.88));
        d = min(d, sdFlatSeg(p, vec2(0.155, -0.44), vec2(0.295, 0.44), hw * 0.88));
    } else if (ch == G_Y) {
        d = sdBox(p - vec2(0.0, -0.21), vec2(hw, 0.21));
        d = min(d, sdFlatSeg(p, vec2(-0.21, 0.44), vec2(0.0, -0.02), hw));
        d = min(d, sdFlatSeg(p, vec2(0.21, 0.44), vec2(0.0, -0.02), hw));
    } else if (ch == G_Z) {
        d = sdBox(p - vec2(0.0, T), vec2(0.215, hw));
        d = min(d, sdBox(p - vec2(0.0, B), vec2(0.215, hw)));
        d = min(d, sdFlatSeg(p, vec2(0.165, 0.34), vec2(-0.165, -0.34), hw));
    }

    return max(d, abs(p.y) - 0.42);
}

float textWidth(int startIdx, int len, float scale, float track) {
    float w = 0.0;
    for (int i = 0; i < len; i++) {
        w += glyphAdv(TEXT_BUF[startIdx + i]);
        if (i + 1 < len) w += track;
    }
    return w * scale;
}

float sdText(vec2 p, int startIdx, int len, float scale, float track) {
    if (abs(p.y) > 0.55 * scale) return 1.0;
    float maxW = float(len) * 0.90 * scale;
    if (p.x < -0.25 * scale || p.x > maxW) return 1.0;

    float d = 1e4;
    float curX = 0.0;
    for (int i = 0; i < len; i++) {
        int ch = TEXT_BUF[startIdx + i];
        float adv = glyphAdv(ch);
        float cx = curX + 0.5 * adv;
        vec2 gp = p / scale - vec2(cx, 0.0);
        if (abs(gp.x) < 0.65) {
            d = min(d, sdGlyph(gp, ch) * scale);
        }
        curX += adv + track;
    }
    return d;
}

float aaCov(float d, float px) {
    return clamp(0.5 - d / px, 0.0, 1.0);
}

vec3 printInk(vec3 base, vec3 pig, float cov, float tooth, float opaque) {
    if (cov <= 0.0) return base;
    vec3 normPig = clamp(pig / C_PAPER, 0.0, 1.0);
    vec3 filt = mix(normPig, sqrt(normPig), 0.24);
    vec3 texFilt = clamp(filt * (1.0 - 0.028 * tooth), 0.0, 1.0);
    vec3 mult = base * mix(vec3(1.0), texFilt, cov);
    vec3 flatCol = mix(base, pig * (1.0 - 0.028 * tooth), cov);
    return mix(mult, flatCol, opaque);
}

vec3 makePaper(vec2 p, vec2 fragCoord, out float tooth) {
    float g1 = vnoise(p * 190.0);
    float g2 = vnoise(p * vec2(440.0, 150.0));
    float g3 = hash21(floor(fragCoord));
    tooth = (g1 * 0.5 + g2 * 0.35 + g3 * 0.15) - 0.5;
    float vig = 1.0 - 0.038 * dot(p * vec2(0.52, 0.92), p * vec2(0.52, 0.92));
    return C_PAPER * vig * (1.0 + 0.022 * tooth);
}

float sdRegMark(vec2 p, vec2 c, float r, float lw) {
    vec2 q = p - c;
    float ring = abs(length(q) - r) - lw;
    float ch = min(sdBox(q, vec2(r * 1.45, lw)), sdBox(q, vec2(lw, r * 1.45)));
    return min(ring, ch);
}

float sdCropCorner(vec2 p, vec2 corner, vec2 sgn, float len, float off, float lw) {
    vec2 q = (p - corner) * sgn;
    float h = sdBox(q - vec2(off + 0.5 * len, 0.0), vec2(0.5 * len, lw));
    float v = sdBox(q - vec2(0.0, off + 0.5 * len), vec2(lw, 0.5 * len));
    return min(h, v);
}

// ============================================================
// ACT I: THE SWISS GRID (Strict 12x4 Modular Grid Alignment)
// ============================================================
vec3 renderAct1(vec2 p, float px, float beat, float tooth, vec3 paper) {
    vec3 col = paper;

    const float marginX = 0.72;
    const float marginY = 0.40;
    const float gutter  = 0.012;
    const float colW    = (2.0 * marginX - 11.0 * gutter) / 12.0;
    const float rowH    = 0.20; // 4 modular rows: -0.40, -0.20, 0.00, +0.20, +0.40

    float exitT = crispOut(beatRamp(beat, 30.2, 1.8));
    vec2 slideOut = vec2(-1.9 * exitT, 0.0);

    float gridFade = crispOut(beatRamp(beat, 0.4, 1.4));
    float ruleW = 0.65 * px;

    float dGrid = 1e4;
    for (int i = 0; i <= 12; i++) {
        float tCol = crispOut(beatRamp(beat, 0.8 + float(i) * 0.22, 0.55));
        if (tCol > 0.0) {
            float gx = -marginX + float(i) * (colW + gutter) - 0.5 * gutter;
            if (i == 0) gx = -marginX;
            if (i == 12) gx = marginX;
            float h = marginY * tCol;
            dGrid = min(dGrid, sdBox(p - slideOut - vec2(gx, 0.0), vec2(ruleW, h)));
            if (i > 0 && i < 12) {
                dGrid = min(dGrid, sdBox(p - slideOut - vec2(gx + gutter, 0.0), vec2(ruleW, h)));
            }
        }
    }
    for (int j = 0; j <= 4; j++) {
        float tRow = crispOut(beatRamp(beat, 1.4 + float(j) * 0.45, 0.60));
        if (tRow > 0.0) {
            float gy = -marginY + float(j) * rowH;
            dGrid = min(dGrid, sdBox(p - slideOut - vec2(0.0, gy), vec2(marginX * tRow, ruleW)));
        }
    }
    col = printInk(col, C_RULE, aaCov(dGrid, px) * 0.58 * gridFade, tooth, 0.7);

    // Block 1: Vermilion Red monolith snapped strictly to cols 0..3 & rows 1..4 (y in [-0.20, +0.40])
    float bRed = snapEase(beatRamp(beat, 4.0, 1.1));
    float rx0 = -marginX;
    float rx1 = -marginX + 4.0 * colW + 3.0 * gutter;
    vec2 redCenter = vec2(0.5 * (rx0 + rx1), mix(0.95, 0.10, bRed)) + slideOut;
    float dRed = sdBox(p - redCenter, vec2(0.5 * (rx1 - rx0), 0.30));
    col = printInk(col, C_RED, aaCov(dRed, px) * step(0.001, bRed), tooth, 0.08);

    // Block 2: Ochre Yellow band snapped strictly to cols 2..9 & row 1..2 (y in [-0.20, 0.00])
    // Printed translucent (0.32) over Red so overlap creates glowing Tangerine Orange!
    float bYel = snapEase(beatRamp(beat, 6.0, 1.1));
    float yx0 = -marginX + 2.0 * (colW + gutter);
    float yx1 = -marginX + 10.0 * colW + 9.0 * gutter;
    vec2 yelCenter = vec2(mix(1.45, 0.5 * (yx0 + yx1), bYel), -0.10) + slideOut;
    float dYel = sdBox(p - yelCenter, vec2(0.5 * (yx1 - yx0), 0.10));
    col = printInk(col, C_YEL, aaCov(dYel, px) * step(0.001, bYel), tooth, 0.30);

    // Block 3: Cobalt Blue pillar snapped strictly to cols 7..10 & rows 0..3 (y in [-0.40, +0.20])
    // Overprints Yellow cleanly into rich Emerald Green!
    float bBlu = snapEase(beatRamp(beat, 8.0, 1.1));
    float bx0 = -marginX + 7.0 * (colW + gutter);
    float bx1 = -marginX + 11.0 * colW + 10.0 * gutter;
    vec2 bluCenter = vec2(0.5 * (bx0 + bx1), mix(-0.92, -0.10, bBlu)) + slideOut;
    float dBlu = sdBox(p - bluCenter, vec2(0.5 * (bx1 - bx0), 0.30));
    col = printInk(col, C_BLUE, aaCov(dBlu, px) * step(0.001, bBlu), tooth, 0.10);

    // Block 4: Carbon Black header bar snapped strictly to cols 4..11 & top half-row (y in [+0.28, +0.40])
    float bBlk = snapEase(beatRamp(beat, 10.0, 0.9));
    float kx0 = -marginX + 4.0 * (colW + gutter);
    float kx1 = marginX;
    vec2 blkCenter = vec2(mix(1.3, 0.5 * (kx0 + kx1), bBlk), 0.34) + slideOut;
    float dBlk = sdBox(p - blkCenter, vec2(0.5 * (kx1 - kx0), 0.06));
    col = printInk(col, C_INK, aaCov(dBlk, px) * step(0.001, bBlk), tooth, 0.94);

    // "INFINITE" centered cleanly across row 3 (y = +0.115)
    float tInf = crispOut(beatRamp(beat, 12.0, 1.8));
    if (tInf > 0.0) {
        float sc1 = 0.165;
        float tx1 = -marginX + 0.02 + (1.0 - tInf) * 0.18;
        vec2 tp1 = p - slideOut - vec2(tx1, 0.115);
        float dInf = 1e4;
        float cx = 0.0;
        for (int i = 0; i < 8; i++) {
            float lt = snapEase(beatRamp(beat, 12.0 + float(i) * 0.35, 0.75));
            int ch = TEXT_BUF[i];
            float adv = glyphAdv(ch);
            if (lt > 0.001) {
                vec2 gp = tp1 / sc1 - vec2(cx + 0.5 * adv, (1.0 - lt) * 0.45);
                if (abs(gp.x) < 0.7 && abs(gp.y) < 0.65) {
                    dInf = min(dInf, sdGlyph(gp, ch) * sc1);
                }
            }
            cx += adv + 0.065;
        }
        col = printInk(col, C_INK, aaCov(dInf, px), tooth, 0.95);
    }

    // "PRESS" centered cleanly inside bottom row 0 (y = -0.300), aligned to col 2
    float tPrs = crispOut(beatRamp(beat, 16.0, 1.8));
    if (tPrs > 0.0) {
        float sc2 = 0.175;
        float tx2 = -marginX + 2.0 * (colW + gutter) + 0.015;
        vec2 tp2 = p - slideOut - vec2(tx2, -0.300);
        float dPrs = 1e4;
        float cx = 0.0;
        for (int i = 0; i < 5; i++) {
            float lt = snapEase(beatRamp(beat, 16.0 + float(i) * 0.45, 0.75));
            int ch = TEXT_BUF[8 + i];
            float adv = glyphAdv(ch);
            if (lt > 0.001) {
                vec2 gp = tp2 / sc2 - vec2(cx + 0.5 * adv, -(1.0 - lt) * 0.45);
                if (abs(gp.x) < 0.7 && abs(gp.y) < 0.65) {
                    dPrs = min(dPrs, sdGlyph(gp, ch) * sc2);
                }
            }
            cx += adv + 0.070;
        }
        col = printInk(col, C_INK, aaCov(dPrs, px), tooth, 0.95);
    }

    float tSub = crispOut(beatRamp(beat, 21.0, 1.2));
    if (tSub > 0.0) {
        float sc3 = 0.032;
        vec2 tp3 = p - slideOut - vec2(kx0 + 0.03, 0.34);
        float dSub = sdText(tp3, 84, 20, sc3, 0.10);
        col = printInk(col, C_PAPER, aaCov(dSub, px) * tSub, tooth, 1.0);
    }

    float dReg = min(sdRegMark(p - slideOut, vec2(-marginX - 0.055, marginY + 0.035), 0.016, 0.7 * px),
                     sdRegMark(p - slideOut, vec2(marginX + 0.055, -marginY - 0.035), 0.016, 0.7 * px));
    col = printInk(col, C_INK, aaCov(dReg, px) * gridFade, tooth, 0.95);

    return col;
}

// ============================================================
// ACT II: MUSICA VIVA (Balanced Margins + Clear Typographic Zone)
// ============================================================
vec3 renderAct2(vec2 p, float px, float beat, float tooth, vec3 paper) {
    vec3 col = paper;
    float b = beat - 32.0;

    float enter = crispOut(beatRamp(b, 0.0, 1.2));
    float exitWipe = crispOut(beatRamp(b, 30.2, 1.8));

    float qFrac = fract(b);
    float qEnv = exp(-5.5 * qFrac);
    float snareEnv = exp(-7.0 * fract(0.5 * (b + 1.0)));

    // Subtle 45-degree diagonal music grid lines
    vec2 pr = rot2(p, -0.25 * PI);
    float dDiagRule = 1e4;
    for (int i = -4; i <= 4; i++) {
        dDiagRule = min(dDiagRule, abs(pr.x - float(i) * 0.19) - 0.55 * px);
    }
    col = printInk(col, C_RULE, aaCov(dDiagRule, px) * 0.35 * enter * (1.0 - exitWipe), tooth, 0.7);

    // Focal center balanced left-of-center so concentric arcs breathe inside sheet margins
    vec2 center = vec2(-0.32, 0.02);
    const vec3 arcCols[6] = vec3[6](C_INK, C_RED, C_BLUE, C_YEL, C_RED, C_BLUE);
    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float app = snapEase(beatRamp(b, 0.6 + fi * 1.1, 1.4));
        if (app <= 0.001) continue;

        float baseR = 0.095 + fi * 0.072;
        float hw = 0.018 + 0.005 * sin(fi * 1.7);
        float pulse = 0.009 * qEnv * (mod(fi, 2.0) < 0.5 ? 1.0 : -0.7);
        float rad = (baseR + pulse) * app;

        float dir = (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
        float angShift = dir * (0.07 * b + 0.16 * sin(b * 0.25 * PI * 0.5 + fi));
        float span = (1.12 + 0.22 * sin(fi * 2.1 + b * 0.2)) * PI * 0.5;

        float subdiv = crispOut(beatRamp(b, 12.0 + fi * 0.8, 1.0));
        float a0 = angShift - span;
        float a1 = angShift + span;
        float dArc = sdArcFlat(p, center, rad, a0, a1, hw);
        if (subdiv > 0.1 && i >= 2) {
            float gap = 0.24;
            float compSpan = max(0.0, (TAU - 2.0 * span - 2.0 * gap)) * subdiv;
            if (compSpan > 0.06) {
                float s0 = a1 + gap;
                float dArc2 = sdArcFlat(p, center, rad, s0, s0 + compSpan, hw);
                dArc = min(dArc, dArc2);
            }
        }

        dArc += exitWipe * 0.8;
        float cov = aaCov(dArc, px) * app * (1.0 - exitWipe);
        float op = (i == 0) ? 0.92 : ((i == 3) ? 0.30 : 0.10);
        col = printInk(col, arcCols[i], cov, tooth, op);
    }

    // Diagonal stepped rectangles in upper-center/right corridor (well clear of lower-right typography!)
    vec2 pDiag = rot2(p - vec2(0.18, 0.16), 0.25 * PI);
    for (int k = 0; k < 6; k++) {
        float fk = float(k);
        float app = snapEase(beatRamp(b, 4.0 + fk * 0.75, 1.0));
        if (app <= 0.001) continue;

        float stepSlide = 0.032 * sin(b * PI * 0.25 - fk * 0.5) * step(10.0, b);
        float sx = -0.22 + fk * 0.095 + stepSlide + exitWipe * 1.4;
        float sy = -0.14 + fk * 0.062 + 0.012 * snareEnv * (mod(fk, 2.0) < 0.5 ? 1.0 : -1.0);
        float bw = 0.030 + fk * 0.005;
        float bh = 0.088 + 0.045 * sin(fk * 1.3 + 0.5);
        float dSq = sdBox(pDiag - vec2(sx, sy), vec2(bw, bh) * app);

        vec3 sqCol = (k == 1 || k == 4) ? C_RED : ((k == 2 || k == 5) ? C_BLUE : ((k == 3) ? C_YEL : C_INK));
        float op = (sqCol == C_INK) ? 0.92 : ((sqCol == C_YEL) ? 0.30 : 0.10);
        col = printInk(col, sqCol, aaCov(dSq, px) * (1.0 - exitWipe), tooth, op);
    }

    // Protected lower-right Swiss typographic block (zero overlaps with arcs or diagonal blocks!)
    float tTitle = crispOut(beatRamp(b, 8.0, 1.5));
    if (tTitle > 0.0) {
        float tx = 0.18 + (1.0 - tTitle) * 0.22 + exitWipe * 1.2;
        float sc = 0.072;
        float dMV = sdText(p - vec2(tx, -0.295), 13, 11, sc, 0.075);
        col = printInk(col, C_INK, aaCov(dMV, px) * tTitle * (1.0 - exitWipe), tooth, 0.96);

        float dSep = sdBox(p - vec2(tx + 0.26, -0.352), vec2(0.26, 0.7 * px));
        col = printInk(col, C_RULE, aaCov(dSep, px) * tTitle * (1.0 - exitWipe), tooth, 0.85);

        float scSub = 0.031;
        float dTZ = sdText(p - vec2(tx, -0.398), 24, 15, scSub, 0.095);
        col = printInk(col, C_RED, aaCov(dTZ, px) * tTitle * (1.0 - exitWipe), tooth, 0.92);
    }

    if (exitWipe > 0.001) {
        float bladePos = mix(1.4, -1.4, exitWipe);
        float dBlade = p.x + 0.35 * p.y - bladePos;
        if (dBlade > 0.0) {
            col = mix(col, C_INK, clamp(dBlade / px, 0.0, 1.0));
        }
    }

    return col;
}

// ============================================================
// ACT III: SAUL BASS KINETIC CUTOUTS (Zero Seams + Clean Separation)
// ============================================================
vec3 renderAct3(vec2 p, float px, float beat, float tooth) {
    float b = beat - 64.0;

    int polarity = 0;
    if (b >= 6.0 && b < 12.0) polarity = 1;
    else if (b >= 12.0 && b < 18.0) polarity = 2;
    else if (b >= 18.0 && b < 24.0) polarity = 3;
    else if (b >= 24.0) polarity = 1;

    float splitShift = 0.04 * sin(floor(b * 0.5) * 1.9);

    vec3 bgL = C_INK, fgL = C_RED;
    vec3 bgR = C_RED, fgR = C_INK;
    if (polarity == 1) {
        bgL = C_INK;   fgL = C_YEL;
        bgR = C_PAPER; fgR = C_INK;
    } else if (polarity == 2) {
        bgL = C_RED;   fgL = C_INK;
        bgR = C_INK;   fgR = C_YEL;
    } else if (polarity == 3) {
        bgL = C_BLUE;  fgL = C_YEL;
        bgR = C_INK;   fgR = C_RED;
    }

    float seamD = (p.x - 0.14 * p.y) - splitShift;
    float sideMix = clamp(0.5 + seamD / (1.2 * px), 0.0, 1.0);
    vec3 bgCol = mix(bgL, bgR, sideMix);
    vec3 col = bgCol * (1.0 + 0.025 * tooth);

    // 1. Seamless Saul Bass jagged paper cutouts using exact sdPoly4 / sdPoly3
    vec2 cutShift = vec2(0.02 * sin(floor(b * 0.5) * 2.3), 0.015 * cos(floor(b * 0.5) * 1.7));

    vec2 p1 = p - cutShift;
    float dLeftShard = sdPoly4(p1, vec2(-0.84, 0.42), vec2(-0.24, 0.45), vec2(-0.36, 0.06), vec2(-0.78, 0.02));
    float dLowTri    = sdPoly3(p1, vec2(-0.82, -0.07), vec2(-0.43, -0.27), vec2(-0.66, -0.47));

    vec2 p2 = p + cutShift * 0.8;
    float dRightShard = sdPoly4(p2, vec2(0.84, 0.06), vec2(0.82, -0.43), vec2(0.26, -0.45), vec2(0.36, -0.06));

    float covL = max(aaCov(dLeftShard, px), aaCov(dLowTri, px));
    float covR = aaCov(dRightShard, px);
    col = mix(col, fgL * (1.0 + 0.02 * tooth), covL);
    col = mix(col, fgR * (1.0 + 0.02 * tooth), covR);

    // 2. Crisp central notched Bass staircase (7 steps, cleanly separated from dLowTri & all glyphs)
    float dStair = 1e4;
    int activeSteps = int(clamp(floor(b * 1.1) + 2.0, 2.0, 7.0));
    float stairPhase = fract(b * 0.25) * 0.024;
    for (int s = 0; s < 7; s++) {
        if (s >= activeSteps) break;
        float fs = float(s);
        float sx = -0.32 + fs * 0.086 + stairPhase;
        float sy = -0.18 + fs * 0.056;
        dStair = min(dStair, sdBox(p - vec2(sx, sy), vec2(0.046, 0.031)));
    }
    vec3 stairCol = (polarity == 1) ? C_RED : ((polarity == 2) ? C_PAPER : C_YEL);
    col = mix(col, stairCol * (1.0 + 0.02 * tooth), aaCov(dStair, px));

    // 3. Tumbling geometric letterforms: 6, 4, K, B, 1, 9, 5, 8 (zero collisions, full contrast)
    const int BASS_CHARS[8] = int[8](G_6, G_4, G_K, G_B, G_1, G_9, G_5, G_8);
    const vec2 BASS_POS[8] = vec2[8](
        vec2(-0.56,  0.24), // 6: centered inside upper-left shard (fgL)
        vec2(-0.60, -0.28), // 4: centered inside lower-left wedge (fgL)
        vec2(-0.15,  0.27), // K: upper-center left pocket (bgL)
        vec2( 0.16, -0.26), // B: lower-center right pocket (bgR)
        vec2( 0.62,  0.26), // 1: upper-right pocket (bgR)
        vec2( 0.56, -0.24), // 9: centered inside lower-right shard (fgR)
        vec2(-0.14, -0.31), // 5: lower-left/center pocket (bgL, clear of staircase & 4 & B)
        vec2( 0.36,  0.26)  // 8: upper-right pocket (bgR, clear of staircase & 1)
    );

    for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float startB = 1.5 + fi * 1.5;
        float tIn = snapEase(beatRamp(b, startB, 1.1));
        if (tIn <= 0.001) continue;

        float beatTick = floor(b * 0.5 + fi * 0.5);
        float tilt = 0.20 * sin(fi * 2.1 + beatTick * 0.85) * (1.0 - 0.5 * step(22.0, b));
        float dropY = (1.0 - tIn) * (mod(fi, 2.0) < 0.5 ? 0.60 : -0.60);
        float bounce = 0.018 * exp(-7.0 * fract(b * 0.5 + fi * 0.25));
        float sc = 0.165 + 0.020 * mod(fi, 2.0);

        vec2 lp = rot2(p - (BASS_POS[i] + vec2(0.0, dropY + bounce)), tilt);
        if (length(lp) < 0.24) {
            float dg = sdGlyph(lp / sc, BASS_CHARS[i]) * sc;
            float gCov = aaCov(dg, px);
            if (gCov > 0.0) {
                vec3 chCol = C_PAPER;
                if (i == 0 || i == 1) {
                    // On fgL shard
                    chCol = (polarity == 1 || polarity == 3) ? C_INK : C_PAPER;
                } else if (i == 2 || i == 6) {
                    // On bgL field
                    chCol = C_PAPER;
                } else if (i == 5) {
                    // On fgR shard
                    chCol = (polarity == 2) ? C_INK : ((polarity == 1) ? C_YEL : C_PAPER);
                } else {
                    // i == 3, 4, 7 on bgR field
                    chCol = (polarity == 1) ? C_INK : C_PAPER;
                }
                col = mix(col, chCol * (1.0 + 0.02 * tooth), gCov);
            }
        }
    }

    float exit3 = crispOut(beatRamp(b, 29.8, 2.2));
    if (exit3 > 0.001) {
        float barMask = 0.0;
        for (int k = 0; k < 6; k++) {
            float fk = float(k);
            float tBar = crispOut(beatRamp(exit3 * 6.0, fk * 0.5, 2.5));
            float by = -0.417 + fk * (1.0 / 6.0);
            float dir = (mod(fk, 2.0) < 0.5 ? 1.0 : -1.0);
            float bx = dir * (1.0 - tBar) * 1.8;
            float dBar = sdBox(p - vec2(bx, by), vec2(0.95, 0.086));
            barMask = max(barMask, aaCov(dBar, px));
        }
        vec3 paperCol = C_PAPER * (1.0 + 0.022 * tooth);
        col = mix(col, paperCol, barMask);
    }

    return col;
}

// ============================================================
// ACT IV: COLOPHON & OVERPRINT FINALE (Aligned Spine + Vivid Swatches)
// ============================================================
vec3 renderAct4(vec2 p, float px, float beat, float tooth, vec3 paper) {
    vec3 col = paper;
    float b = beat - 96.0;

    const float mx = 0.74;
    const float my = 0.41;

    // Shared exact Swiss left optical axis for monolith, hero headline, and colophon
    const float scH = 0.105;
    const float scC = 0.032;
    const float xAxis = -mx + 0.020; // -0.720
    float wInf = textWidth(0, 8, scH, 0.065);
    float xStart = xAxis - 0.058 * scH;
    float xPress = xStart + wInf + 0.065;
    float xSpine = xPress - 0.032;

    float tFrame = crispOut(beatRamp(b, 0.2, 1.4));
    float lw = 0.65 * px;
    float dRules = 1e4;
    dRules = min(dRules, sdBox(p - vec2(0.0,  my), vec2(mx * tFrame, lw)));
    dRules = min(dRules, sdBox(p - vec2(0.0, -0.145), vec2(mx * tFrame, lw)));
    dRules = min(dRules, sdBox(p - vec2(0.0, -0.315), vec2(mx * tFrame, lw)));
    dRules = min(dRules, sdBox(p - vec2(0.0, -my), vec2(mx * tFrame, lw)));
    dRules = min(dRules, sdBox(p - vec2(xSpine, 0.1325), vec2(lw, 0.2775 * tFrame)));
    col = printInk(col, C_RULE, aaCov(dRules, px) * 0.68 * tFrame, tooth, 0.75);

    // 1. Vermilion Red monolith (left edge strictly aligned to xAxis = -0.720)
    float tRed = snapEase(beatRamp(b, 1.2, 1.4));
    vec2 redP = p - vec2(mix(-1.2, xAxis + 0.185, tRed), 0.135);
    float dRed = sdBox(redP, vec2(0.185, 0.245));
    col = printInk(col, C_RED, aaCov(dRed, px) * step(0.001, tRed), tooth, 0.08);

    // 2. Cobalt Blue concentric arcs overlapping Red -> Plum Violet!
    float tBlu = snapEase(beatRamp(b, 2.8, 1.6));
    if (tBlu > 0.001) {
        vec2 arcC = vec2(-0.18, -0.07);
        float dArcs = 1e4;
        for (int i = 0; i < 3; i++) {
            float r = (0.135 + float(i) * 0.080) * tBlu;
            dArcs = min(dArcs, sdArcFlat(p, arcC, r, 0.18 * PI, 0.92 * PI, 0.024));
        }
        col = printInk(col, C_BLUE, aaCov(dArcs, px), tooth, 0.10);
    }

    // 3. Ochre Yellow diagonal bars overlapping BOTH Cobalt arcs & Red edge (Orange & Emerald!)
    // Shifted cleanly left of the 64KB badge so zero corner peeks under the black box!
    float tYel = snapEase(beatRamp(b, 4.4, 1.5));
    if (tYel > 0.001) {
        vec2 pStep = rot2(p - vec2(0.04, 0.13), 0.25 * PI);
        float dSteps = 1e4;
        for (int k = 0; k < 4; k++) {
            float fk = float(k);
            float sx = -0.14 + fk * 0.092 + (1.0 - tYel) * 0.55;
            float sy = -0.06 + fk * 0.032;
            dSteps = min(dSteps, sdBox(pStep - vec2(sx, sy), vec2(0.030, 0.120)));
        }
        col = printInk(col, C_YEL, aaCov(dSteps, px), tooth, 0.30);
    }

    // 4. Clean isolated Carbon Black "64KB" badge
    float tBlk = snapEase(beatRamp(b, 6.0, 1.3));
    if (tBlk > 0.001) {
        float by = mix(0.65, 0.275, tBlk);
        float dBlk = sdBox(p - vec2(0.56, by), vec2(0.14, 0.105));
        col = printInk(col, C_INK, aaCov(dBlk, px), tooth, 1.0);

        float scK = 0.058;
        float wK = textWidth(76, 4, scK, 0.075);
        vec2 tpK = p - vec2(0.56 - 0.5 * wK, by);
        float dK = sdText(tpK, 76, 4, scK, 0.075);
        col = printInk(col, C_PAPER, aaCov(dK, px), tooth, 1.0);
    }

    // 5. Hero Title Lockup aligned to spine
    float tTitle = crispOut(beatRamp(b, 7.5, 1.8));
    if (tTitle > 0.0) {
        vec2 tpInf = p - vec2(xStart + (1.0 - tTitle) * 0.15, -0.230);
        float dInf = sdText(tpInf, 0, 8, scH, 0.065);
        col = printInk(col, C_INK, aaCov(dInf, px) * tTitle, tooth, 0.96);

        vec2 tpPrs = p - vec2(xPress + (1.0 - tTitle) * 0.15, -0.230);
        float dPrs = sdText(tpPrs, 8, 5, scH, 0.065);
        col = printInk(col, C_RED, aaCov(dPrs, px) * tTitle, tooth, 0.92);
    }

    // 6. Colophon Line: "INFINITE PRESS · 64KB · ZURICH / 1958" (left edge aligned to xAxis)
    float tCol = crispOut(beatRamp(b, 9.5, 1.6));
    if (tCol > 0.0) {
        vec2 tpC = p - vec2(xAxis - 0.058 * scC, -0.362 + (1.0 - tCol) * -0.04);
        float dCol = sdText(tpC, 39, 37, scC, 0.085);
        col = printInk(col, C_INK, aaCov(dCol, px) * tCol, tooth, 0.96);
    }

    // 7. 7 Spot-Ink & Overprint Test Swatches (Red, Yel, Blue, Orange[R+Y], Emerald[B+Y], Plum[R+B], Black)
    float tSw = crispOut(beatRamp(b, 11.2, 2.0));
    if (tSw > 0.0) {
        const float swW = 0.022;
        const float swH = 0.016;
        const float swGap = 0.008;
        float sx0 = mx - 7.0 * (2.0 * swW) - 6.0 * swGap + swW;
        for (int s = 0; s < 7; s++) {
            float st = snapEase(beatRamp(b, 11.2 + float(s) * 0.25, 0.5));
            if (st <= 0.001) continue;
            vec2 scPos = vec2(sx0 + float(s) * (2.0 * swW + swGap), -0.362);
            float dSw = sdBox(p - scPos, vec2(swW, swH) * st);
            float cov = aaCov(dSw, px);
            if (s == 0) col = printInk(col, C_RED, cov, tooth, 0.08);
            else if (s == 1) col = printInk(col, C_YEL, cov, tooth, 0.30);
            else if (s == 2) col = printInk(col, C_BLUE, cov, tooth, 0.10);
            else if (s == 3) {
                // Red + translucent Yellow -> glowing Tangerine Orange!
                col = printInk(col, C_RED, cov, tooth, 0.08);
                col = printInk(col, C_YEL, cov, tooth, 0.30);
            } else if (s == 4) {
                // Yellow + translucent Blue -> rich Emerald Green!
                col = printInk(col, C_YEL, cov, tooth, 0.30);
                col = printInk(col, C_BLUE, cov, tooth, 0.10);
            } else if (s == 5) {
                // Blue + translucent Red -> deep Plum Violet!
                col = printInk(col, C_BLUE, cov, tooth, 0.10);
                col = printInk(col, C_RED, cov, tooth, 0.16);
            } else {
                col = printInk(col, C_INK, cov, tooth, 0.96);
            }
        }
    }

    // 8. Registration Marks & Corner Crop Marks
    float tReg = crispOut(beatRamp(b, 10.5, 1.5));
    if (tReg > 0.0) {
        float mlw = 0.75 * px;
        float dMarks = 1e4;
        dMarks = min(dMarks, sdCropCorner(p, vec2(-mx,  my), vec2(-1.0,  1.0), 0.032, 0.012, mlw));
        dMarks = min(dMarks, sdCropCorner(p, vec2( mx,  my), vec2( 1.0,  1.0), 0.032, 0.012, mlw));
        dMarks = min(dMarks, sdCropCorner(p, vec2(-mx, -my), vec2(-1.0, -1.0), 0.032, 0.012, mlw));
        dMarks = min(dMarks, sdCropCorner(p, vec2( mx, -my), vec2( 1.0, -1.0), 0.032, 0.012, mlw));
        dMarks = min(dMarks, sdRegMark(p, vec2(0.0,  my + 0.032), 0.014, mlw));
        dMarks = min(dMarks, sdRegMark(p, vec2(0.0, -my - 0.032), 0.014, mlw));
        dMarks = min(dMarks, sdRegMark(p, vec2(-mx - 0.042, 0.0), 0.014, mlw));
        dMarks = min(dMarks, sdRegMark(p, vec2( mx + 0.042, 0.0), 0.014, mlw));
        col = printInk(col, C_INK, aaCov(dMarks, px) * tReg, tooth, 0.96);
    }

    return col;
}

void main() {
    if (uFrame <= 0 || uFrame >= 3839) {
        fragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec2 res = uRes;
    vec2 p = (gl_FragCoord.xy - 0.5 * res) / res.y;
    float px = 1.0 / res.y;

    float t = float(uFrame) / 60.0;
    float beat = t * 2.0;

    float tooth = 0.0;
    vec3 paper = makePaper(p, gl_FragCoord.xy, tooth);

    vec3 col;
    if (uFrame < 960) {
        col = renderAct1(p, px, beat, tooth, paper);
    } else if (uFrame < 1920) {
        col = renderAct2(p, px, beat, tooth, paper);
    } else if (uFrame < 2880) {
        col = renderAct3(p, px, beat, tooth);
    } else {
        col = renderAct4(p, px, beat, tooth, paper);
    }

    float fadeIn  = smoothstep(0.0, 20.0, float(uFrame));
    float fadeOut = 1.0 - smoothstep(3760.0, 3839.0, float(uFrame));
    col *= fadeIn * fadeOut;

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
