#version 450 core
in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform sampler2D u_cloud;
uniform sampler2D u_cloudDepth;

const float PI = 3.14159265359;
const float R_E = 520.0;
const float R_ATM = 578.0;
const vec3 EARTH_C = vec3(0.0, -520.0, 0.0);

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

float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm2(vec2 p) {
    float s = 0.0, a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
        s += a * noise2(p);
        p = m * p * 2.04 + vec2(11.3, 7.1);
        a *= 0.5;
    }
    return s;
}

vec2 raySphere(vec3 ro, vec3 rd, vec3 c, float r) {
    vec3 oc = ro - c;
    float b = dot(oc, rd);
    float h = b * b - (dot(oc, oc) - r * r);
    if (h < 0.0) return vec2(-1.0);
    float s = sqrt(h);
    return vec2(-b - s, -b + s);
}

float hg(float cosT, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * cosT, 0.001), 1.5));
}

vec2 raySegDist(vec3 ro, vec3 rd, vec3 a, vec3 b) {
    vec3 u = rd;
    vec3 v = b - a;
    vec3 w = ro - a;
    float a0 = dot(u, u);
    float b0 = dot(u, v);
    float c0 = dot(v, v);
    float d0 = dot(u, w);
    float e0 = dot(v, w);
    float D = a0 * c0 - b0 * b0;
    float sN, sD = D;
    float tN, tD = D;
    if (D < 1e-6) {
        sN = 0.0; sD = 1.0;
        tN = e0;  tD = c0;
    } else {
        sN = (b0 * e0 - c0 * d0);
        tN = (a0 * e0 - b0 * d0);
        if (sN < 0.0) { sN = 0.0; tN = e0; tD = c0; }
    }
    if (tN < 0.0) {
        tN = 0.0;
        sN = max(-d0, 0.0);
        sD = a0;
    } else if (tN > tD) {
        tN = tD;
        sN = max(-d0 + b0, 0.0);
        sD = a0;
    }
    float sc = (abs(sN) < 1e-6) ? 0.0 : sN / sD;
    float tc = (abs(tN) < 1e-6) ? 0.0 : tN / tD;
    vec3 dP = w + sc * u - tc * v;
    return vec2(length(dP), sc);
}

/* ---------------- Lightning Strikes (full-res with capsule cull) ---------------- */
float strikeEnvelope(float t, float t0, float dur) {
    float dt = t - t0;
    if (dt < 0.0 || dt > dur) return 0.0;
    float x = dt / dur;
    float p1 = exp(-pow((x - 0.06) * 28.0, 2.0)) * 0.70;
    float p2 = exp(-pow((x - 0.16) * 22.0, 2.0)) * 1.15;
    float p3 = exp(-pow((x - 0.30) * 15.0, 2.0)) * 0.55;
    float tail = exp(-x * 4.8) * smoothstep(0.0, 0.07, x) * 0.35;
    return clamp(p1 + p2 + p3 + tail, 0.0, 1.25);
}

struct Strike {
    vec3 a;
    vec3 b;
    float env;
    vec3 col;
    float seed;
};

void getStrikes(float t, out Strike s[4]) {
    float e0 = strikeEnvelope(t, 12.6, 1.4) + strikeEnvelope(t, 28.8, 1.6);
    vec3 a0 = (t < 20.0) ? vec3(1.2, 8.8, 1.5) : vec3(-1.8, 9.2, 1.2);
    vec3 b0 = (t < 20.0) ? vec3(0.4, 3.2, 0.8) : vec3(0.4, 4.2, -0.2);
    s[0] = Strike(a0, b0, e0 * 0.85, vec3(0.45, 0.42, 1.55), 11.3);

    float e1 = strikeEnvelope(t, 37.6, 1.7) + strikeEnvelope(t, 56.8, 1.9) * 0.85;
    vec3 a1 = (t < 53.0) ? vec3(-1.3, 11.6, 2.2) : vec3(0.2, 11.4, 0.6);
    vec3 b1 = (t < 53.0) ? vec3(0.2, 7.6, 2.7) : vec3(-0.6, 7.8, -0.4);
    s[1] = Strike(a1, b1, e1 * 1.10, vec3(0.40, 0.68, 1.60), 23.7);

    float e2 = strikeEnvelope(t, 41.8, 1.5) + strikeEnvelope(t, 44.0, 2.2) * 1.20;
    s[2] = Strike(vec3(0.7, 11.8, 2.2), vec3(1.3, 7.8, 1.9), e2 * 1.15, vec3(0.55, 0.38, 1.65), 37.1);

    float e3 = strikeEnvelope(t, 44.1, 2.0) * 0.85 + strikeEnvelope(t, 48.9, 1.8) * 1.15;
    s[3] = Strike(vec3(-1.4, 11.7, 2.4), vec3(-2.1, 8.0, 2.7), e3 * 0.95, vec3(0.32, 0.78, 1.65), 53.9);
}

vec2 noise12(float x, float seed) {
    float i = floor(x);
    float f = x - i;
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash22(vec2(i, seed)), hash22(vec2(i + 1.0, seed)), u) - 0.5;
}

vec3 boltVert(vec3 a, vec3 b, vec3 t1, vec3 t2, float u, float seed) {
    float env = sin(u * PI);
    vec2 n = noise12(u * 8.5, seed) * vec2(0.72, 0.66)
           + noise12(u * 32.0 + 3.7, seed + 5.1) * vec2(0.28, 0.25)
           + noise12(u * 96.0 + 11.3, seed + 19.4) * vec2(0.11, 0.10);
    return mix(a, b, u) + (t1 * n.x + t2 * n.y) * env;
}

void evalBoltRay(vec3 ro, vec3 rd, vec3 a, vec3 b, float seed, float trunkCapDist, out vec4 trunkOut, out vec4 forkOut) {
    vec3 ab = b - a;
    vec3 dir = normalize(ab);
    vec3 up = abs(dir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(dir, up));
    vec3 t2 = cross(dir, t1);

    float minD = 1e6, hitT = 1e6, hitU = 0.0;
    float fMinD = 1e6, fHitT = 1e6, fHitU = 1.0;

    if (trunkCapDist <= 1.25) {
        vec3 cPrev = a;
        for (int c = 0; c < 6; c++) {
            float u1 = float(c + 1) / 6.0;
            vec3 cCur = (c == 5) ? b : boltVert(a, b, t1, t2, u1, seed);
            if (raySegDist(ro, rd, cPrev, cCur).x < 0.95) {
                float u0 = float(c) / 6.0;
                vec3 prev = cPrev;
                for (int j = 1; j <= 6; j++) {
                    float u = u0 + float(j) / 36.0;
                    vec3 cur = (j == 6) ? cCur : boltVert(a, b, t1, t2, u, seed);
                    vec2 rs = raySegDist(ro, rd, prev, cur);
                    if (rs.x < minD) { minD = rs.x; hitT = rs.y; hitU = u; }
                    prev = cur;
                }
            }
            cPrev = cCur;
        }
    }

    vec3 fA = boltVert(a, b, t1, t2, 0.26, seed);
    vec3 fB = mix(a, b, 0.86) + t1 * (1.40 * (hash12(vec2(seed, 1.0)) - 0.5)) + t2 * 1.15;
    if (raySegDist(ro, rd, fA, fB).x < 1.05) {
        vec3 cPrev = fA;
        for (int c = 0; c < 4; c++) {
            float u1 = float(c + 1) * 0.25;
            vec3 cCur = (c == 3) ? fB : boltVert(fA, fB, t1, t2, u1, seed + 29.0);
            if (raySegDist(ro, rd, cPrev, cCur).x < 0.85) {
                float u0 = float(c) * 0.25;
                vec3 prev = cPrev;
                for (int j = 1; j <= 4; j++) {
                    float u = u0 + float(j) / 16.0;
                    vec3 cur = (j == 4) ? cCur : boltVert(fA, fB, t1, t2, u, seed + 29.0);
                    vec2 rs = raySegDist(ro, rd, prev, cur);
                    float wScale = mix(1.45, 3.8, smoothstep(0.55, 1.0, u));
                    float wd = rs.x * wScale;
                    if (wd < fMinD) { fMinD = wd; fHitT = rs.y; fHitU = u; }
                    prev = cur;
                }
            }
            cPrev = cCur;
        }
    }

    vec3 f2A = boltVert(a, b, t1, t2, 0.54, seed);
    vec3 f2B = b - t1 * 1.15 - t2 * 0.85 + vec3(0.0, -0.35, 0.0);
    if (raySegDist(ro, rd, f2A, f2B).x < 1.05) {
        vec3 cPrev = f2A;
        for (int c = 0; c < 3; c++) {
            float u1 = float(c + 1) / 3.0;
            vec3 cCur = (c == 2) ? f2B : boltVert(f2A, f2B, t1, t2, u1, seed + 67.0);
            if (raySegDist(ro, rd, cPrev, cCur).x < 0.85) {
                float u0 = float(c) / 3.0;
                vec3 prev = cPrev;
                for (int j = 1; j <= 4; j++) {
                    float u = u0 + float(j) / 12.0;
                    vec3 cur = (j == 4) ? cCur : boltVert(f2A, f2B, t1, t2, u, seed + 67.0);
                    vec2 rs = raySegDist(ro, rd, prev, cur);
                    float wScale = mix(1.65, 4.2, smoothstep(0.55, 1.0, u));
                    float wd = rs.x * wScale;
                    if (wd < fMinD) { fMinD = wd; fHitT = rs.y; fHitU = u; }
                    prev = cur;
                }
            }
            cPrev = cCur;
        }
    }

    vec3 f3A = boltVert(a, b, t1, t2, 0.40, seed);
    vec3 f3B = mix(a, b, 0.72) - t1 * 1.25 + t2 * 0.72;
    if (raySegDist(ro, rd, f3A, f3B).x < 1.05) {
        vec3 cPrev = f3A;
        for (int c = 0; c < 2; c++) {
            float u1 = float(c + 1) * 0.5;
            vec3 cCur = (c == 1) ? f3B : boltVert(f3A, f3B, t1, t2, u1, seed + 93.0);
            if (raySegDist(ro, rd, cPrev, cCur).x < 0.85) {
                float u0 = float(c) * 0.5;
                vec3 prev = cPrev;
                for (int j = 1; j <= 5; j++) {
                    float u = u0 + float(j) / 10.0;
                    vec3 cur = (j == 5) ? cCur : boltVert(f3A, f3B, t1, t2, u, seed + 93.0);
                    vec2 rs = raySegDist(ro, rd, prev, cur);
                    float wScale = mix(1.85, 4.5, smoothstep(0.50, 1.0, u));
                    float wd = rs.x * wScale;
                    if (wd < fMinD) { fMinD = wd; fHitT = rs.y; fHitU = u; }
                    prev = cur;
                }
            }
            cPrev = cCur;
        }
    }

    trunkOut = vec4(minD, hitT, hitU, 0.0);
    forkOut  = vec4(fMinD, fHitT, fHitU, 0.0);
}

/* ---------------- Camera Path Across All 4 Acts ---------------- */
void getCamera(float t, out vec3 pos, out vec3 target, out float roll, out float fovDeg) {
    vec3 p0 = vec3( 2.6, 0.16, -22.5), t0 = vec3(-0.4, 3.0,  0.0); float r0 = -0.04, f0 = 52.0;
    vec3 p1 = vec3( 1.6, 0.21, -14.8), t1 = vec3(-0.2, 3.4,  0.0); float r1 =  0.04, f1 = 50.0;
    vec3 p2 = vec3(-1.8, 0.75,  -9.6), t2 = vec3(-0.1, 4.1,  0.0); float r2 =  0.14, f2 = 52.0;
    vec3 p3 = vec3(-16.0, 5.20,-10.5), t3 = vec3( 0.2, 8.0,  0.5); float r3 =  0.20, f3 = 52.0;
    vec3 p4 = vec3(-4.2, 9.15,  -3.6), t4 = vec3( 0.2, 9.8,  1.4); float r4 = -0.10, f4 = 58.0;
    vec3 p5 = vec3( 0.8, 9.85,  -1.5), t5 = vec3(-0.2,10.0,  2.4); float r5 =  0.08, f5 = 60.0;
    vec3 p6 = vec3( 0.3,11.90,  -2.1), t6 = vec3( 0.0,13.8,  0.8); float r6 =  0.04, f6 = 56.0;
    vec3 p7 = vec3( 0.0,19.40, -11.5), t7 = vec3( 0.0,12.2, 16.0); float r7 =  0.00, f7 = 52.0;
    vec3 p8 = vec3( 0.0,27.20, -20.5), t8 = vec3( 0.0,12.2, 28.0); float r8 =  0.00, f8 = 50.0;
    vec3 p9 = vec3( 0.0,30.60, -26.5), t9 = vec3( 0.0,11.4, 30.0); float r9 =  0.00, f9 = 48.0;

    float times[10] = float[](0.0, 10.5, 18.0, 26.5, 35.0, 44.2, 51.0, 57.5, 64.0, 72.0);
    vec3 ps[10] = vec3[](p0, p1, p2, p3, p4, p5, p6, p7, p8, p9);
    vec3 ts[10] = vec3[](t0, t1, t2, t3, t4, t5, t6, t7, t8, t9);
    float rs[10] = float[](r0, r1, r2, r3, r4, r5, r6, r7, r8, r9);
    float fs[10] = float[](f0, f1, f2, f3, f4, f5, f6, f7, f8, f9);

    int idx = 0;
    for (int i = 0; i < 8; i++) {
        if (t >= times[i + 1]) idx = i + 1;
    }
    float span = max(times[idx + 1] - times[idx], 0.001);
    float u = clamp((t - times[idx]) / span, 0.0, 1.0);
    int i0 = max(idx - 1, 0);
    int i1 = idx;
    int i2 = min(idx + 1, 9);
    int i3 = min(idx + 2, 9);
    float u2 = u * u, u3 = u2 * u;
    #define CATMULL(arr) (0.5 * ((2.0 * arr[i1]) + (-arr[i0] + arr[i2]) * u + (2.0 * arr[i0] - 5.0 * arr[i1] + 4.0 * arr[i2] - arr[i3]) * u2 + (-arr[i0] + 3.0 * arr[i1] - 3.0 * arr[i2] + arr[i3]) * u3))
    pos = CATMULL(ps);
    target = CATMULL(ts);
    roll = CATMULL(rs);
    fovDeg = CATMULL(fs);
    #undef CATMULL

    float h = length(pos - EARTH_C) - R_E;
    if (h < 0.14) {
        pos = EARTH_C + normalize(pos - EARTH_C) * (R_E + 0.14);
    }
    float turbAmp = smoothstep(17.0, 24.0, t) * (1.0 - smoothstep(53.0, 57.5, t));
    pos.x += (sin(t * 2.1) * 0.03 + sin(t * 5.3) * 0.012) * turbAmp;
    pos.y += cos(t * 2.7) * 0.025 * turbAmp;
    roll  += sin(t * 1.9) * 0.014 * turbAmp;
}

/* ---------------- Atmospheric Scattering & 2D-Cubemap Starfield ---------------- */
vec3 evalStars(vec3 rd) {
    vec3 col = vec3(0.0);
    vec3 galN = normalize(vec3(0.32, 0.80, -0.50));
    float bandD = dot(rd, galN);
    float band = exp(-bandD * bandD * 14.44);
    if (band > 0.008) {
        float dust = fbm2(vec2(atan(rd.z, rd.x) * 3.8, bandD * 6.5));
        float rift = smoothstep(0.02, 0.16, abs(bandD + (dust - 0.5) * 0.09));
        col += vec3(0.055, 0.080, 0.140) * band * (0.45 + 0.85 * dust) * (0.35 + 0.65 * rift);
    }

    vec3 a = abs(rd);
    vec2 suv;
    float faceId;
    if (a.x >= a.y && a.x >= a.z) {
        suv = rd.yz / a.x; faceId = (rd.x > 0.0) ? 1.0 : 2.0;
    } else if (a.y >= a.x && a.y >= a.z) {
        suv = rd.xz / a.y; faceId = (rd.y > 0.0) ? 3.0 : 4.0;
    } else {
        suv = rd.xy / a.z; faceId = (rd.z > 0.0) ? 5.0 : 6.0;
    }

    float scales[3] = float[](26.0, 54.0, 102.0);
    for (int l = 0; l < 3; l++) {
        float sc = scales[l];
        vec2 p = suv * sc + vec2(faceId * 17.3, float(l) * 31.7);
        vec2 id = floor(p);
        vec2 f = fract(p);
        vec2 rnd = hash22(id);
        float thresh = (l == 0) ? 0.86 : (l == 1 ? 0.80 : 0.72);
        if (rnd.x > thresh) {
            vec2 sp = 0.2 + 0.6 * hash22(id + 7.1);
            float d = length(f - sp);
            float mag = pow((rnd.x - thresh) / (1.0 - thresh), 2.8);
            float sz = mix(0.036, 0.088, mag);
            float core = smoothstep(sz, 0.0, d);
            float halo = exp(-d * 26.0) * 0.32 * mag;
            float glint = (mag > 0.72)
                ? (exp(-abs(f.x - sp.x) * 24.0) * exp(-abs(f.y - sp.y) * 8.0) +
                   exp(-abs(f.y - sp.y) * 24.0) * exp(-abs(f.x - sp.x) * 8.0)) * 0.24 * mag
                : 0.0;
            vec3 tint = mix(vec3(0.68, 0.86, 1.35), vec3(1.35, 0.92, 0.64), rnd.y);
            col += tint * (core * (0.45 + 3.2 * mag) + halo + glint);
        }
    }
    return col;
}

vec3 evalSky(vec3 ro, vec3 rd, vec3 sunDir, float maxDist, out vec3 skyTrans) {
    vec2 atm = raySphere(ro, rd, EARTH_C, R_ATM);
    float t0 = max(atm.x, 0.0);
    float t1 = min(atm.y, maxDist);
    skyTrans = vec3(1.0);
    if (t1 <= t0) return vec3(0.0);

    const vec3 betaR = vec3(0.0046, 0.0128, 0.0365);
    const vec3 betaO = vec3(0.0048, 0.0028, 0.0001);
    const float betaM = 0.0028;
    const float HR = 5.0;
    const float HM = 1.15;

    const int STEPS = 12;
    float dt = (t1 - t0) / float(STEPS);
    vec3 sumR = vec3(0.0);
    vec3 sumM = vec3(0.0);
    float odR = 0.0, odM = 0.0, odO = 0.0;

    for (int i = 0; i < STEPS; i++) {
        vec3 p = ro + rd * (t0 + (float(i) + 0.5) * dt);
        float h = max(length(p - EARTH_C) - R_E, 0.0);
        float dR = exp(-h / HR) * dt;
        float dM = exp(-h / HM) * dt;
        float dO = exp(-pow((h - 21.0) / 7.5, 2.0)) * dt;
        odR += dR; odM += dM; odO += dO;

        vec2 sAtm = raySphere(p, sunDir, EARTH_C, R_ATM);
        vec2 sEar = raySphere(p, sunDir, EARTH_C, R_E - 0.5);
        if (sEar.x > 0.0 && sEar.x < sAtm.y) continue;
        float sLen = max(sAtm.y, 0.0);
        float sdt = sLen / 4.0;
        float sOdR = 0.0, sOdM = 0.0, sOdO = 0.0;
        for (int j = 0; j < 4; j++) {
            vec3 sp = p + sunDir * ((float(j) + 0.5) * sdt);
            float sh = max(length(sp - EARTH_C) - R_E, 0.0);
            sOdR += exp(-sh / HR) * sdt;
            sOdM += exp(-sh / HM) * sdt;
            sOdO += exp(-pow((sh - 21.0) / 7.5, 2.0)) * sdt;
        }
        vec3 tau = betaR * (odR + sOdR) + vec3(betaM * 1.15) * (odM + sOdM) + betaO * (odO + sOdO);
        vec3 att = exp(-tau);
        sumR += dR * att;
        sumM += dM * att;
    }

    skyTrans = exp(-(betaR * odR + vec3(betaM * 1.15) * odM + betaO * odO));
    float mu = dot(rd, sunDir);
    float pR = 0.059683 * (1.0 + mu * mu);
    float pM = hg(mu, 0.84);
    float sunE = 11.5;
    vec3 sky = (sumR * betaR * pR + sumM * betaM * pM) * sunE;
    vec2 hitEarth = raySphere(ro, rd, EARTH_C, R_E);
    if (hitEarth.x < 0.0 || hitEarth.x > maxDist) {
        float corona = exp(-(1.0 - max(mu, 0.0)) * 450.0) * 0.42;
        sky += corona * skyTrans * vec3(1.5, 0.72, 0.36);
    }
    return sky;
}

/* ---------------- Storm-Tossed Ocean Shader (Act I) ---------------- */
float oceanHeight(vec2 xz, float time) {
    float s1 = pow(0.5 + 0.5 * sin(dot(xz, vec2(0.31, 0.95)) * 11.0 + time * 2.6 + noise2(xz * 1.8) * 1.6), 2.3) * 0.012;
    float s2 = pow(0.5 + 0.5 * sin(dot(xz, vec2(-0.48, 0.88)) * 17.5 + time * 3.3 + noise2(xz * 2.6) * 1.4), 2.3) * 0.007;
    float c1 = (fbm2(xz * 4.8 + vec2(time * 0.9, time * 2.1)) - 0.5) * 0.015;
    float c2 = (fbm2(xz * 16.0 + vec2(-time * 1.4, time * 3.0)) - 0.5) * 0.006;
    return s1 + s2 + c1 + c2;
}

vec3 oceanNormal(vec2 xz, float time, float dist) {
    float eps = max(0.006, dist * 0.0014);
    float hL = oceanHeight(xz - vec2(eps, 0.0), time);
    float hR = oceanHeight(xz + vec2(eps, 0.0), time);
    float hD = oceanHeight(xz - vec2(0.0, eps), time);
    float hU = oceanHeight(xz + vec2(0.0, eps), time);
    return normalize(vec3(hL - hR, 2.0 * eps, hD - hU));
}

/* ---------------- Main Full-Res Composite ---------------- */
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float aspect = u_res.x / u_res.y;
    float t = u_time;

    vec3 camPos, camTarget;
    float camRoll, fovDeg;
    getCamera(t, camPos, camTarget, camRoll, fovDeg);

    vec3 worldUp = normalize(camPos - EARTH_C);
    vec3 fwd = normalize(camTarget - camPos);
    vec3 right0 = normalize(cross(fwd, worldUp));
    vec3 up0 = cross(right0, fwd);
    float cr = cos(camRoll), sr = sin(camRoll);
    vec3 right = right0 * cr + up0 * sr;
    vec3 up = up0 * cr - right0 * sr;

    vec2 ndc = uv * 2.0 - 1.0;
    float tanHalfFov = tan(radians(fovDeg) * 0.5);
    vec3 rd = normalize(fwd + right * (ndc.x * aspect * tanHalfFov) + up * (ndc.y * tanHalfFov));

    vec3 sunDir = normalize(vec3(0.72, 0.036, 0.69));
    vec3 sunCol = vec3(1.70, 0.76, 0.42);

    vec2 hitE = raySphere(camPos, rd, EARTH_C, R_E);
    bool hitsOcean = (hitE.x > 0.0);
    float maxDist = hitsOcean ? hitE.x : 265.0;

    vec3 oceanPos = camPos + rd * maxDist;
    float camH = length(camPos - EARTH_C) - R_E;
    if (hitsOcean && maxDist < 10.0 && camH < 3.0) {
        float tRay = maxDist - 0.08;
        for (int i = 0; i < 6; i++) {
            vec3 pTry = camPos + rd * max(tRay, 0.04);
            float hTry = length(pTry - EARTH_C) - R_E;
            float wH = oceanHeight(pTry.xz, t);
            tRay += (hTry - wH) * 0.65;
        }
        maxDist = max(tRay, 0.04);
        oceanPos = camPos + rd * maxDist;
    }

    vec4 cSamp = texture(u_cloud, uv);
    vec4 dSamp = texture(u_cloudDepth, uv);
    vec3 cloudLight = cSamp.rgb;
    float transmittance = clamp(cSamp.a, 0.0, 1.0);
    float cloudOp = max(1.0 - transmittance, dSamp.g);
    float cloudDist = (dSamp.g > 0.015) ? clamp((dSamp.r / dSamp.g) * 265.0, 0.0, maxDist) : maxDist;
    float cloudNear = (dSamp.a > 0.004) ? clamp((dSamp.b / dSamp.a) * 265.0, 0.0, cloudDist) : cloudDist;

    Strike strikes[4];
    getStrikes(t, strikes);

    /* Optimization 1: Lossless Bolt Capsule-Cull + Full-Res Crisp Lightning Bolts */
    for (int k = 0; k < 4; k++) {
        if (strikes[k].env > 0.01) {
            vec2 capRS = raySegDist(camPos, rd, strikes[k].a, strikes[k].b);
            if (capRS.x <= 2.60) {
                vec4 trunkHit, forkHit;
                evalBoltRay(camPos, rd, strikes[k].a, strikes[k].b, strikes[k].seed, capRS.x, trunkHit, forkHit);
                if (trunkHit.x < 0.42 && trunkHit.y < maxDist) {
                    float bd = trunkHit.x;
                    float uT = trunkHit.z;
                    float tipT = smoothstep(1.0, 0.84, uT);
                    float arcCore = exp(-bd * 230.0) * 9.5;
                    float arcGlow = exp(-bd * 18.0) * 1.15;
                    float occ = mix(1.0, transmittance, smoothstep(cloudNear - 0.6, cloudDist + 0.6, trunkHit.y));
                    cloudLight += occ * (vec3(1.10, 1.20, 1.55) * arcCore + strikes[k].col * arcGlow) * strikes[k].env * (0.35 + 0.65 * tipT);
                }
                if (forkHit.x < 0.35 && forkHit.y < maxDist) {
                    float fd = forkHit.x;
                    float uF = forkHit.z;
                    float tipF = smoothstep(1.0, 0.58, uF);
                    float fCore = exp(-fd * 250.0) * 6.0;
                    float fGlow = exp(-fd * 22.0) * 0.70;
                    float occ = mix(1.0, transmittance, smoothstep(cloudNear - 0.6, cloudDist + 0.6, forkHit.y));
                    cloudLight += occ * (vec3(1.05, 1.15, 1.50) * fCore + strikes[k].col * fGlow) * strikes[k].env * tipF;
                }
            }
        }
    }

    vec3 bgCol = vec3(0.0);
    if (transmittance > 0.001) {
        if (hitsOcean) {
            vec3 skyTrans;
            vec3 airCol = evalSky(camPos, rd, sunDir, maxDist, skyTrans);
            vec3 surfN = normalize(oceanPos - EARTH_C);
            vec3 n = oceanNormal(oceanPos.xz, t, maxDist);
            n = normalize(mix(n, surfN, smoothstep(4.5, 38.0, maxDist)));
            vec3 V = -rd;
            float NdotV = max(dot(n, V), 0.001);
            float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

            vec3 reflDir = reflect(rd, n);
            reflDir.y = max(reflDir.y, 0.02);
            vec3 rSkyT;
            vec3 reflCol = evalSky(oceanPos, reflDir, sunDir, 220.0, rSkyT);
            float wallRefl = smoothstep(0.32, 0.88, dot(normalize(reflDir.xz + vec2(1e-4)), normalize(vec2(0.0, 1.0))))
                           * smoothstep(0.65, 0.01, reflDir.y);
            reflCol = mix(reflCol, vec3(0.008, 0.014, 0.030), wallRefl * 0.88);
            reflCol += strikes[0].col * strikes[0].env * wallRefl * 0.35;

            vec3 H = normalize(sunDir + V);
            float NdotH = max(dot(n, H), 0.0);
            float spec = (NdotH > 0.001) ? (pow(NdotH, 260.0) * 4.5 + pow(NdotH, 36.0) * 0.22) : 0.0;
            vec3 sunRefl = sunCol * spec * skyTrans;

            float crest = oceanHeight(oceanPos.xz, t) * 58.0;
            float sss = pow(max(dot(rd, sunDir) * 0.5 + 0.5, 0.0), 3.0) * smoothstep(0.18, 0.98, crest);
            vec3 waterCol = vec3(0.002, 0.008, 0.019) + vec3(0.010, 0.038, 0.048) * sss;

            float foamDist = 1.0 - smoothstep(3.0, 11.0, maxDist);
            float foamMask = 0.0;
            if (foamDist > 0.001) {
                float streak = fbm2(oceanPos.xz * vec2(16.0, 5.0) + vec2(0.0, t * 2.6));
                foamMask = smoothstep(0.78, 1.05, crest * 0.60 + streak * 0.45) * foamDist;
            }
            vec3 foamCol = vec3(0.20, 0.26, 0.34) + sunCol * 0.08;

            vec3 oceanShaded = mix(waterCol, reflCol, fresnel) + sunRefl;
            oceanShaded = mix(oceanShaded, foamCol, foamMask * 0.50);
            bgCol = oceanShaded * skyTrans + airCol;
        } else {
            vec3 skyTrans;
            vec3 sky = evalSky(camPos, rd, sunDir, 280.0, skyTrans);
            bgCol = sky;
            if (camH > 10.0) {
                float skyBright = dot(sky, vec3(0.3, 0.5, 0.2));
                float starVis = smoothstep(10.0, 17.5, camH) * exp(-skyBright * 2.0);
                if (starVis > 0.004) {
                    bgCol += evalStars(rd) * skyTrans * starVis;
                }
            }
        }
    }

    vec3 cloudSkyT = vec3(1.0);
    vec3 cloudAir = vec3(0.0);
    float airSuppress = 1.0 - smoothstep(14.0, 26.0, t) * (1.0 - smoothstep(52.0, 58.0, t)) * 0.90;
    if (cloudOp > 0.002) {
        cloudAir = evalSky(camPos, rd, sunDir, min(cloudDist, 50.0), cloudSkyT);
    }
    vec3 finalCol = cloudLight * mix(vec3(1.0), cloudSkyT, airSuppress)
                  + cloudAir * (1.0 - transmittance) * airSuppress
                  + bgCol * transmittance;

    fragColor = vec4(max(finalCol, vec3(0.0)), 1.0);
}
