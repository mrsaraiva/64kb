#version 450 core
/* Shared math, estuary layout, sky/dusk atmosphere, and camera basis */

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
}

float vnoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);
    return mix(mix(nx00, nx10, u.y), mix(nx01, nx11, u.y), u.z);
}

float fbm2(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; ++i) {
        s += a * vnoise2(p);
        p = m * p * 2.04 + 13.7;
        a *= 0.5;
    }
    return s;
}

float fbm3(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; ++i) {
        s += a * vnoise3(p);
        p = p * 2.07 + 7.3;
        a *= 0.5;
    }
    return s;
}

/* Winding estuary channel centerline & half-width */
float channelX(float z) {
    return 0.68 * sin(z * 0.16 + 0.35) + 0.22 * cos(z * 0.075);
}

float channelWidth(float z) {
    float wz = max(z + 2.5, 0.0);
    return 1.65 + 0.10 * wz + 0.004 * wz * wz;
}

void getCameraRay(vec2 uv, vec2 res, vec3 ro, vec3 ta, float focal, out vec3 rd) {
    vec2 p = (uv * 2.0 - 1.0) * vec2(res.x / res.y, 1.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    rd = normalize(p.x * uu + p.y * vv + focal * ww);
}

/* Rich chiaroscuro dusk palette from golden hour (7.5 deg) to deep indigo blue hour (-5 deg) */
void getAtmosphere(float sunElev, out vec3 sunCol, out vec3 skyFill, out vec3 horizonCol, out vec3 zenithCol) {
    float d1 = smoothstep(7.5, 2.0, sunElev);
    float d2 = smoothstep(2.0, -1.2, sunElev);
    float d3 = smoothstep(-1.2, -4.8, sunElev);

    zenithCol = mix(vec3(0.075, 0.165, 0.34), vec3(0.045, 0.075, 0.21), d1);
    zenithCol = mix(zenithCol, vec3(0.018, 0.030, 0.115), d2);
    zenithCol = mix(zenithCol, vec3(0.005, 0.011, 0.046), d3);

    horizonCol = mix(vec3(1.10, 0.66, 0.30), vec3(1.02, 0.38, 0.21), d1);
    horizonCol = mix(horizonCol, vec3(0.58, 0.21, 0.17), d2);
    horizonCol = mix(horizonCol, vec3(0.52, 0.15, 0.055), d3);

    sunCol = mix(vec3(2.35, 1.38, 0.52), vec3(1.95, 0.72, 0.28), d1);
    sunCol = mix(sunCol, vec3(1.05, 0.35, 0.16), d2);
    sunCol = mix(sunCol, vec3(0.32, 0.11, 0.05), d3);

    skyFill = mix(vec3(0.16, 0.22, 0.32), vec3(0.13, 0.15, 0.26), d1);
    skyFill = mix(skyFill, vec3(0.075, 0.095, 0.20), d2);
    skyFill = mix(skyFill, vec3(0.024, 0.040, 0.115), d3);
}

vec3 evalSky(vec3 rd, vec3 sunDir, float sunElev, float time) {
    vec3 sunCol, skyFill, horizonCol, zenithCol;
    getAtmosphere(sunElev, sunCol, skyFill, horizonCol, zenithCol);

    float y = max(rd.y, 0.0);
    float dusk = clamp((7.5 - sunElev) / 12.5, 0.0, 1.0);
    /* Copper horizon band narrows tightly toward the horizon in blue hour */
    float hExp = mix(4.2, 16.5, pow(dusk, 1.4));
    float hMix = exp(-y * hExp);
    vec3 midCol = mix(skyFill * 1.35, mix(horizonCol, zenithCol, 0.55), 0.5);
    vec3 col = mix(zenithCol, midCol, exp(-y * mix(2.2, 3.8, dusk)));
    col = mix(col, horizonCol, hMix);

    /* Solar aureole + soft sun disc */
    float sunDot = max(dot(rd, sunDir), 0.0);
    float visSun = smoothstep(-2.0, 2.5, sunElev);
    col += sunCol * (0.24 * pow(sunDot, 5.0) + 0.62 * pow(sunDot, 32.0)) * (0.25 + 0.75 * visSun);
    float disc = smoothstep(0.99935, 0.99982, dot(rd, sunDir)) * visSun;
    col += sunCol * disc * 3.5;

    /* Stretched estuarine evening clouds */
    if (rd.y > 0.012) {
        vec2 cuv = rd.xz / (rd.y + 0.09);
        cuv.x *= 0.42;
        cuv += vec2(time * 0.011, time * 0.004);
        float c1 = fbm2(cuv * 1.15);
        float c2 = fbm2(cuv * 2.55 + 4.1);
        float cloud = smoothstep(0.46, 0.79, c1 * 0.72 + c2 * 0.28);
        float fadeH = smoothstep(0.012, 0.14, rd.y);
        float sunEdge = smoothstep(0.35, 0.75, c1) * (0.25 + 0.75 * pow(sunDot, 3.0));
        vec3 cDark = mix(zenithCol * 0.65, vec3(0.015, 0.020, 0.062), dusk);
        vec3 cLit = horizonCol * (0.65 + 0.85 * pow(sunDot, 2.0)) * (1.0 - 0.45 * dusk);
        vec3 cCol = mix(cDark, cLit, clamp(sunEdge * 1.25, 0.0, 1.0));
        col = mix(col, cCol, cloud * fadeH * 0.58);
    }

    /* Crisp circular pinpoint dusk stars in blue hour (zero blocky squares) */
    if (dusk > 0.62 && rd.y > 0.14) {
        vec2 suv = (rd.xz / (rd.y + 0.15)) * 85.0;
        vec2 sid = floor(suv);
        vec2 sf = fract(suv) - 0.5;
        vec2 rnd = hash22(sid);
        if (rnd.x > 0.988) {
            vec2 off = (rnd - 0.5) * 0.45;
            float d = length(sf - off);
            float pt = exp(-d * d * 240.0);
            float tw = 0.7 + 0.3 * sin(time * 2.1 + rnd.y * 80.0);
            col += vec3(0.75, 0.86, 1.0) * pt * (dusk - 0.62) * 2.4 * tw * smoothstep(0.14, 0.40, rd.y);
        }
    }
    return col;
}

/* Simplified canopy + bank blocker density for volumetric god-rays */
float canopyBlocker(vec3 p) {
    float cx = channelX(p.z);
    float cw = channelWidth(p.z);
    float dx = abs(p.x - cx);
    float bank = smoothstep(cw - 0.85, cw + 0.75, dx) * smoothstep(4.6, 1.5, p.y);
    float arch1 = exp(-dot(p - vec3(-1.1, 2.3, -1.2), p - vec3(-1.1, 2.3, -1.2)) * 0.38);
    float arch2 = exp(-dot(p - vec3(1.5, 2.4, 0.4), p - vec3(1.5, 2.4, 0.4)) * 0.35);
    float arch3 = exp(-dot(p - vec3(-1.2, 2.6, 5.8), p - vec3(-1.2, 2.6, 5.8)) * 0.25);
    float arch4 = exp(-dot(p - vec3(2.0, 2.5, 5.6), p - vec3(2.0, 2.5, 5.6)) * 0.25);
    float d = max(bank, clamp(arch1 + arch2 + arch3 + arch4, 0.0, 1.0));
    float gaps = vnoise3(p * vec3(2.1, 1.5, 2.1));
    return d * smoothstep(0.24, 0.72, gaps);
}
