#version 450 core
in vec2 vUV;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outVol;

uniform vec2 uRes;
uniform float uTime;

#define MAT_SKY      0
#define MAT_SAND     1
#define MAT_CONCRETE 2
#define MAT_BRASS    3
#define MAT_WATER    4

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm2(vec2 p) {
    float s = 0.0, a = 0.5;
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
        s += a * noise2(p);
        p = m * p * 2.03 + 11.7;
        a *= 0.5;
    }
    return s;
}

float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

/* Continuous sculpted barchan desert sand dunes extending smoothly to horizon */
float duneHeight(vec2 xz) {
    float warp = fbm2(xz * 0.025) * 1.4;
    float w1 = sin(xz.x * 0.055 + xz.y * 0.028 + warp);
    float ridge = pow(max(1.0 - abs(w1), 0.0), 1.75) * 1.85;
    float w2 = sin(xz.x * 0.11 - xz.y * 0.075 + 1.2) * 0.42;
    float d = ridge + w2 - 0.92;

    float bx = smoothstep(9.8, 14.8, abs(xz.x));
    float bz = smoothstep(15.4, 22.0, abs(xz.y));
    float outside = max(bx, bz);

    float path = (1.0 - smoothstep(3.8, 9.2, abs(xz.x))) * smoothstep(-27.0, -17.5, xz.y) * step(xz.y, -13.8);
    float h = mix(-1.45, d, outside);
    h = mix(h, -0.46, path * 0.82);
    return h;
}

/* Monumental Brutalist Solar Sanctuary SDF */
float mapConcrete(vec3 p, out float isBrass) {
    isBrass = 0.0;

    float outer = sdBox(p - vec3(0.0, 4.7, 0.0), vec3(10.2, 5.9, 15.8));
    float batter = clamp((11.6 - p.y) * 0.075, 0.0, 0.9);
    float frontWings = sdBox(p - vec3(0.0, 5.2, -14.9), vec3(12.2 + batter, 6.4, 1.3));
    float shell = min(outer, frontWings);

    float hall = sdBox(p - vec3(0.0, 4.9, 0.1), vec3(9.0, 4.9, 13.9));
    float d = max(shell, -hall);

    // Sunken central water basin
    float basin = sdBox(p - vec3(0.0, 0.05, -0.4), vec3(2.45, 0.48, 11.8));
    d = max(d, -basin);

    // Stepped Scarpa water kerbs
    vec3 kp = p - vec3(0.0, 0.03, -0.4);
    kp.x = abs(kp.x) - 2.65;
    d = min(d, sdBox(kp, vec3(0.22, 0.09, 11.8)));

    // Interior buttress ribs (5 pairs at z = -10, -5, 0, +5, +10)
    float qz = p.z - 5.0 * clamp(round(p.z * 0.2), -2.0, 2.0);
    vec3 rp = vec3(abs(p.x) - 8.2, p.y - 4.9, qz);
    d = min(d, sdBox(rp, vec3(1.05, 5.0, 0.42)));

    // Ceiling coffer beams ONLY at z = -10, -5, 0 (clear of oculus at z=+6.2)
    float cz = p.z - (5.0 * clamp(round((p.z + 5.0) * 0.2), -1.0, 1.0) - 5.0);
    d = min(d, sdBox(vec3(p.x, p.y - 9.55, cz), vec3(9.1, 0.34, 0.36)));

    // Low sculptural forecourt wing plinths & approach terrace
    vec3 wp = vec3(abs(p.x) - 5.4, p.y + 0.1, p.z + 18.8);
    d = min(d, sdBox(wp, vec3(0.45, 0.82, 3.0)));
    d = min(d, sdBox(p - vec3(0.0, -0.35, -19.5), vec3(4.8, 0.30, 4.0)));

    // Roof perimeter parapet
    float roofRim = max(
        sdBox(p - vec3(0.0, 10.95, 0.0), vec3(10.2, 0.38, 15.8)),
        -sdBox(p - vec3(0.0, 11.15, 0.0), vec3(9.55, 0.58, 15.15))
    );
    d = min(d, roofRim);

    // Front threshold entry portal
    d = max(d, -sdBox(p - vec3(0.0, 3.6, -15.0), vec3(2.25, 3.9, 2.2)));

    // Front facade vertical light slits (x = +-5.2, +-8.4)
    float fx = abs(p.x);
    float fxk = 5.2 + 3.2 * clamp(round((fx - 5.2) / 3.2), 0.0, 1.0);
    d = max(d, -sdBox(vec3(fx - fxk, p.y - 5.4, p.z + 15.0), vec3(0.24, 4.4, 2.2)));

    // East & West Clerestory colonnade light bays (z = -7.5, -2.5, +2.5, +7.5), width 1.6m, y=1.8..9.4
    float sz = p.z - (2.5 + 5.0 * clamp(round((p.z - 2.5) * 0.2), -2.0, 1.0));
    d = max(d, -sdBox(vec3(abs(p.x) - 9.6, p.y - 5.6, sz), vec3(1.6, 3.8, 0.72)));

    // Wide Stepped Roof Oculus centered at (0.0, +6.2)
    vec2 op = p.xz - vec2(0.0, 6.2);
    float ro = length(op);
    float oc1 = max(ro - 4.35, abs(p.y - 9.92) - 0.34);
    float oc2 = max(ro - 4.12, abs(p.y - 10.22) - 0.30);
    float oc3 = max(ro - 3.90, abs(p.y - 10.60) - 0.45);
    d = max(d, -min(oc1, min(oc2, oc3)));

    // Central Altar & Tilted Solar Gnomon (z = +9.4)
    float podium1 = sdBox(p - vec3(0.0, 0.04, 9.4), vec3(1.68, 0.40, 1.32));
    float podium2 = sdBox(p - vec3(0.0, 0.56, 9.4), vec3(1.18, 0.15, 0.88));
    vec3 gp = p - vec3(0.0, 0.70, 9.4);
    gp.yz = rot2(-0.28) * gp.yz;
    float gnomon = sdBox(gp - vec3(0.0, 1.00, 0.0), vec3(0.44, 1.04, 0.21));
    float brassLine = sdBox(gp - vec3(0.0, 1.01, 0.0), vec3(0.032, 1.03, 0.222));

    float altar = min(min(podium1, podium2), gnomon);
    if (brassLine < d && brassLine < altar) {
        isBrass = 1.0;
        d = brassLine;
    } else {
        d = min(d, altar);
    }
    return d;
}

float mapShadow(vec3 p) {
    float b;
    float dc = mapConcrete(p, b);
    float ds = p.y - duneHeight(p.xz);
    return min(dc, ds);
}

float map(vec3 p, out int mat) {
    float isBrass;
    float dc = mapConcrete(p, isBrass);
    float ds = p.y - duneHeight(p.xz);
    float d = dc;
    mat = (isBrass > 0.5) ? MAT_BRASS : MAT_CONCRETE;

    if (ds < d) {
        d = ds;
        mat = MAT_SAND;
    }

    float wBox = sdBox(p - vec3(0.0, -0.10, -0.4), vec3(2.45, 0.002, 11.8));
    float altarCut = sdBox(p - vec3(0.0, -0.10, 9.4), vec3(1.72, 0.5, 1.36));
    float dw = max(wBox, -altarCut);
    if (dw < d) {
        d = dw;
        mat = MAT_WATER;
    }
    return d;
}

vec3 calcNormal(vec3 p) {
    int m;
    vec2 e = vec2(0.0020, -0.0020);
    return normalize(
        e.xyy * map(p + e.xyy, m) +
        e.yyx * map(p + e.yyx, m) +
        e.yxy * map(p + e.yxy, m) +
        e.xxx * map(p + e.xxx, m)
    );
}

float softShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
    float res = 1.0;
    float t = mint;
    for (int i = 0; i < 88; i++) {
        vec3 p = ro + rd * t;
        if (p.y > 11.4 || (abs(p.x) > 13.8 && p.y > 2.2) || (abs(p.z) > 17.5 && p.y > 2.2)) break;
        float h = mapShadow(p);
        if (h < 0.0012) return 0.0;
        res = min(res, k * h / t);
        t += clamp(h * 0.85, 0.018, 1.25);
        if (t > maxt) break;
    }
    return clamp(res, 0.0, 1.0);
}

/* Continuous soft-penumbra volumetric shadow (eliminates slit Nyquist ringing!) */
float volShadow(vec3 p, vec3 rd) {
    float res = 1.0;
    float t = 0.06;
    for (int i = 0; i < 48; i++) {
        vec3 sp = p + rd * t;
        if (sp.y > 11.4) break;
        if ((abs(sp.x) > 13.5 || abs(sp.z) > 17.0) && sp.y > 2.0) break;
        float h = mapShadow(sp);
        if (h < 0.006) return 0.0;
        res = min(res, 22.0 * h / max(t, 0.15));
        t += clamp(h * 0.85, 0.05, 1.15);
        if (t > 44.0) break;
    }
    return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 p, vec3 n) {
    float occ = 0.0, sca = 1.0;
    for (int i = 0; i < 5; i++) {
        float h = 0.05 + 0.22 * float(i);
        float d = mapShadow(p + h * n);
        occ += (h - d) * sca;
        sca *= 0.66;
    }
    return clamp(1.0 - 1.45 * occ, 0.08, 1.0);
}

/* Sun & Sky evolution across 72 seconds */
void getSun(float t, out vec3 sunDir, out vec3 sunCol, out float sunPow,
            out vec3 skyZen, out vec3 skyHor, out float nightAmt) {
    float elev, az;
    if (t < 18.0) {
        float u = t / 18.0;
        elev = mix(-0.055, 0.24, smoothstep(0.06, 1.0, u));
        az = mix(0.66, 0.40, u);
    } else if (t < 36.0) {
        float u = (t - 18.0) / 18.0;
        elev = mix(0.24, 0.94, u);
        az = mix(0.40, -0.14, u);
    } else if (t < 56.0) {
        if (t < 40.5) {
            float u = (t - 36.0) / 4.5;
            elev = mix(0.94, 1.38, smoothstep(0.0, 1.0, u));
            az = mix(-0.14, -0.75, u);
        } else {
            // Drops steeply into rich low-angle Golden Hour (~13 deg at t=49s) angled toward altar & apse
            float u = (t - 40.5) / 15.5;
            elev = mix(1.38, 0.03, pow(u, 0.36));
            az = mix(-0.75, -3.14159 + 0.42, smoothstep(0.0, 0.26, u));
        }
    } else {
        float u = (t - 56.0) / 16.0;
        elev = mix(0.03, -0.35, smoothstep(0.0, 0.32, u));
        az = -3.0;
    }

    float ce = cos(elev), se = sin(elev);
    sunDir = normalize(vec3(cos(az) * ce, se, sin(az) * ce));

    float lowSun = smoothstep(-0.03, 0.07, elev) * (1.0 - smoothstep(0.18, 0.44, elev));
    float highSun = smoothstep(0.28, 0.92, elev);
    nightAmt = 1.0 - smoothstep(-0.14, 0.02, elev);

    vec3 dawnCol = vec3(1.0, 0.28, 0.06);
    vec3 goldCol = vec3(1.0, 0.44, 0.11);
    vec3 noonCol = vec3(1.0, 0.90, 0.78);
    sunCol = mix(dawnCol, goldCol, smoothstep(0.02, 0.20, elev));
    sunCol = mix(sunCol, noonCol, highSun);

    sunPow = mix(0.0, 7.0, smoothstep(-0.02, 0.06, elev)) + 3.4 * highSun + 2.6 * lowSun;

    vec3 dayZen = vec3(0.05, 0.17, 0.46);
    vec3 dayHor = vec3(0.30, 0.42, 0.62);
    vec3 gldZen = vec3(0.05, 0.09, 0.24);
    vec3 gldHor = vec3(0.82, 0.34, 0.12);
    vec3 ngtZen = vec3(0.006, 0.014, 0.040);
    vec3 ngtHor = vec3(0.018, 0.036, 0.082);

    skyZen = mix(gldZen, dayZen, highSun);
    skyHor = mix(gldHor, dayHor, highSun);
    skyZen = mix(skyZen, ngtZen, nightAmt);
    skyHor = mix(skyHor, ngtHor, nightAmt);
}

/* Smooth cinematic camera choreography */
void getCamera(float t, out vec3 ro, out vec3 ta, out float focal) {
    vec3 p0 = vec3(-8.5, 2.75, -46.0), t0 = vec3(0.5, 4.8, -14.0);
    vec3 p1 = vec3(-5.8, 2.45, -34.0), t1 = vec3(0.8, 4.6, -13.5);
    vec3 p2 = vec3( 0.0, 2.20, -16.2), t2 = vec3(0.0, 3.5,   4.0);
    vec3 p3 = vec3( 0.0, 2.05, -11.8), t3 = vec3(1.2, 3.6,   4.5);
    vec3 p4 = vec3(-5.2, 2.10,  -8.4), t4 = vec3(2.8, 3.6,   4.8);
    vec3 p5 = vec3(-5.6, 3.05,  -2.4), t5 = vec3(1.2, 4.2,   6.2);
    vec3 p6 = vec3(-2.6, 1.35,  -3.2), t6 = vec3(0.0, 5.8,   6.5);
    vec3 p7 = vec3( 4.8, 1.95,  -6.2), t7 = vec3(-2.4, 3.2,  6.2);
    vec3 p8 = vec3( 0.0, 1.02, -10.8), t8 = vec3(0.0, 0.85,  6.2);
    vec3 p9 = vec3( 0.0, 1.00, -10.3), t9 = vec3(0.0, 0.82,  6.2);

    focal = 0.85;
    if (t < 11.0) {
        float u = smoothstep(0.0, 11.0, t);
        ro = mix(p0, p1, u); ta = mix(t0, t1, u);
        focal = mix(0.88, 0.84, u);
    } else if (t < 17.5) {
        float u = smoothstep(11.0, 17.5, t);
        ro = mix(p1, p2, u); ta = mix(t1, t2, u);
        focal = mix(0.84, 0.80, u);
    } else if (t < 20.5) {
        float u = smoothstep(17.5, 20.5, t);
        ro = mix(p2, p3, u); ta = mix(t2, t3, u);
        focal = 0.80;
    } else if (t < 25.5) {
        float u = smoothstep(20.5, 25.5, t);
        ro = mix(p3, p4, u); ta = mix(t3, t4, u);
        focal = 0.78;
    } else if (t < 34.5) {
        float u = smoothstep(25.5, 34.5, t);
        ro = mix(p4, p5, u); ta = mix(t4, t5, u);
        focal = 0.78;
    } else if (t < 41.5) {
        float u = smoothstep(34.5, 41.5, t);
        ro = mix(p5, p6, u); ta = mix(t5, t6, u);
        focal = mix(0.78, 0.72, u);
    } else if (t < 50.5) {
        float u = smoothstep(41.5, 50.5, t);
        ro = mix(p6, p7, u); ta = mix(t6, t7, u);
        focal = mix(0.72, 0.78, u);
    } else if (t < 59.0) {
        float u = smoothstep(50.5, 59.0, t);
        ro = mix(p7, p8, u); ta = mix(t7, t8, u);
        focal = mix(0.78, 0.56, u);
    } else {
        float u = smoothstep(59.0, 72.0, t);
        ro = mix(p8, p9, u); ta = mix(t8, t9, u);
        focal = 0.56;
    }
}

vec3 evalStars(vec3 rd, float t, float nightAmt) {
    if (nightAmt < 0.02 || rd.y < -0.02) return vec3(0.0);
    vec3 sr = rd;
    sr.xz = rot2(t * 0.032) * sr.xz;
    sr.yz = rot2(0.18) * sr.yz;

    vec3 col = vec3(0.0);
    for (int i = 0; i < 3; i++) {
        float scale = (i == 0) ? 70.0 : ((i == 1) ? 142.0 : 255.0);
        vec3 p = sr * scale;
        vec3 id = floor(p);
        vec3 f = fract(p) - 0.5;
        float r = hash13(id + float(i) * 19.7);
        float thresh = (i == 0) ? 0.942 : (i == 1 ? 0.955 : 0.970);
        if (r > thresh) {
            vec3 off = vec3(hash13(id + 1.1), hash13(id + 2.3), hash13(id + 3.7)) - 0.5;
            float d = length(f - off * 0.50);
            float br = smoothstep(0.22, 0.02, d);
            float mag = pow((r - thresh) / (1.0 - thresh), 1.35);
            vec3 tint = mix(vec3(0.68, 0.85, 1.0), vec3(1.0, 0.86, 0.62), hash13(id + 9.4));
            col += tint * br * mag * (i == 0 ? 5.6 : (i == 1 ? 3.0 : 1.5));
        }
    }
    float band = exp(-pow(sr.x * 1.9 + sr.z * 0.85, 2.0) * 2.1);
    float dust = fbm2(sr.xz * 4.2 + sr.y * 2.0);
    col += vec3(0.055, 0.088, 0.17) * band * dust * 1.7;
    return col * nightAmt * smoothstep(-0.02, 0.12, rd.y);
}

vec3 evalSky(vec3 rd, vec3 sunDir, vec3 sunCol, float sunPow,
             vec3 skyZen, vec3 skyHor, float nightAmt, float t, bool showDisk) {
    float h = max(rd.y, 0.0);
    vec3 sky = mix(skyHor, skyZen, pow(h, 0.55));
    float mu = max(dot(rd, sunDir), 0.0);
    float mie = pow(mu, 7.0) * 0.42 + pow(mu, 48.0) * 1.3;
    sky += sunCol * mie * (1.0 - nightAmt * 0.95) * (0.20 + 0.05 * sunPow);
    if (showDisk && sunDir.y > -0.04) {
        float disk = smoothstep(0.99935, 0.99975, dot(rd, sunDir));
        sky += sunCol * disk * (16.0 + sunPow * 2.0) * (1.0 - nightAmt);
    }
    sky += evalStars(rd, t, nightAmt);
    return sky;
}

/* Board-formed concrete with authentic cedar plank relief, panel seams & tie-cones */
void concreteMaterial(vec3 p, inout vec3 n, out vec3 albedo, out float rough, out float microAO) {
    vec3 an = abs(n);
    vec2 uv;
    bool horiz = (an.y > 0.70);
    if (horiz) uv = p.xz;
    else if (an.x > an.z) uv = vec2(p.z, p.y);
    else uv = vec2(p.x, p.y);

    float macro = fbm2(uv * 0.44 + 3.1);
    float damp = 1.0 - 0.34 * (1.0 - smoothstep(-0.1, 1.45, p.y));
    albedo = vec3(0.44, 0.41, 0.37) * (0.82 + 0.28 * macro) * damp;
    rough = 0.62 + 0.24 * macro;
    microAO = 1.0;

    if (!horiz) {
        vec2 pUV = uv / vec2(1.80, 0.90);
        vec2 pid = floor(pUV);
        vec2 pf = fract(pUV);

        float pTone = hash12(pid) * 0.14 - 0.07;
        albedo *= (1.0 + pTone);
        float seamX = min(pf.x, 1.0 - pf.x) * 1.80;
        float seamY = min(pf.y, 1.0 - pf.y) * 0.90;
        float seam = 1.0 - smoothstep(0.004, 0.015, min(seamX, seamY));
        microAO *= (1.0 - 0.62 * seam);

        float plankIdx = floor(uv.y / 0.225);
        float plankF = fract(uv.y / 0.225);
        float plankSeam = 1.0 - smoothstep(0.002, 0.008, min(plankF, 1.0 - plankF) * 0.225);
        float plankShift = hash12(vec2(pid.x, plankIdx)) * 0.09 - 0.045;
        float grain = fbm2(vec2(uv.x * 1.3 + plankShift * 19.0, uv.y * 34.0));
        albedo *= (1.0 + plankShift + (grain - 0.5) * 0.16);
        microAO *= (1.0 - 0.28 * plankSeam);

        vec2 tieGrid = vec2(pf.x * 3.0, pf.y * 2.0);
        vec2 tf = (fract(tieGrid) - 0.5) * vec2(0.60, 0.45);
        float td = length(tf);
        float holeMask = 1.0 - smoothstep(0.025, 0.040, td);
        microAO *= (1.0 - 0.78 * holeMask);

        vec3 tanU = (an.x > an.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
        vec3 tanV = vec3(0.0, 1.0, 0.0);
        float grit = noise2(uv * 28.0) - 0.5;
        vec2 tieGrad = (td < 0.044 && td > 0.001) ? (tf / td) * holeMask * 0.48 : vec2(0.0);
        n = normalize(n + tanU * (tieGrad.x + grit * 0.025) + tanV * (tieGrad.y + (grain - 0.5) * 0.07 + plankSeam * 0.10));
    } else {
        // Horizontal floor / ceiling soffit 1.8m x 1.8m architectural cast concrete slabs
        vec2 suv = uv / 1.80;
        vec2 sid = floor(suv);
        vec2 pf = fract(suv);
        float tileTone = hash12(sid + 13.7) * 0.12 - 0.06;
        float distX = min(pf.x, 1.0 - pf.x) * 1.80;
        float distY = min(pf.y, 1.0 - pf.y) * 1.80;
        float seam = 1.0 - smoothstep(0.005, 0.022, min(distX, distY));
        albedo *= (1.0 + tileTone) * (1.0 - 0.36 * seam);
        microAO *= (1.0 - 0.58 * seam);
        float gx = (pf.x < 0.5 ? -1.0 : 1.0) * (1.0 - smoothstep(0.0, 0.026, distX));
        float gy = (pf.y < 0.5 ? -1.0 : 1.0) * (1.0 - smoothstep(0.0, 0.026, distY));
        float grit = noise2(uv * 18.0) - 0.5;
        n = normalize(n + vec3(grit * 0.03 + gx * 0.08, 0.0, (noise2(uv * 18.0 + 7.1) - 0.5) * 0.03 + gy * 0.08));
    }
}

vec3 shadeSurface(vec3 p, vec3 geoN, vec3 rd, int mat, vec3 sunDir, vec3 sunCol, float sunPow,
                  vec3 skyZen, vec3 skyHor, float nightAmt, float t) {
    vec3 n = geoN;
    vec3 albedo = vec3(0.45);
    float rough = 0.75;
    float microAO = 1.0;

    if (mat == MAT_CONCRETE) {
        concreteMaterial(p, n, albedo, rough, microAO);
    } else if (mat == MAT_SAND) {
        // Fine desert wind ripples without zebra stripes at grazing sunrise
        float warp = fbm2(p.xz * 0.75) * 4.8;
        float rip = sin(p.x * 24.0 + p.z * 8.0 + warp);
        float ripDx = cos(p.x * 24.0 + p.z * 8.0 + warp);
        n = normalize(n + vec3(ripDx * 0.012, 0.0, ripDx * 0.004));
        float gran = noise2(p.xz * 52.0);
        albedo = mix(vec3(0.56, 0.40, 0.24), vec3(0.66, 0.49, 0.31), 0.5 + 0.5 * rip) * (0.92 + 0.14 * gran);
        rough = 0.88;
    } else if (mat == MAT_BRASS) {
        albedo = vec3(0.90, 0.68, 0.28);
        rough = 0.22;
    }

    // Use unperturbed geometric normal geoN for shadow & AO ray offsets (zero stipple teeth!)
    float ao = calcAO(p, geoN) * microAO;
    float sh = (sunPow > 0.01) ? softShadow(p + geoN * 0.018, sunDir, 0.04, 52.0, 22.0) : 0.0;

    float ndl = max(dot(n, sunDir), 0.0);
    vec3 h = normalize(sunDir - rd);
    float ndh = max(dot(n, h), 0.0);
    float specPow = mix(128.0, 14.0, rough);
    float specAmt = mix(0.06, 0.90, float(mat == MAT_BRASS));
    float spec = pow(ndh, specPow) * (specPow + 2.0) * 0.05 * specAmt;
    vec3 direct = (albedo * (1.0 - float(mat == MAT_BRASS) * 0.6) + spec * mix(vec3(1.0), albedo, float(mat == MAT_BRASS))) * sunCol * sunPow * ndl * sh;

    // Soft sky-lit Nocturne oculus glow (smooth wide Gaussian avoids hard floor apron edge)
    vec3 moonDir = normalize(vec3(0.0, 0.96, 0.28));
    float mndl = max(dot(n, moonDir), 0.0);
    float msh = (nightAmt > 0.05) ? softShadow(p + geoN * 0.018, moonDir, 0.04, 34.0, 1.4) : 0.0;
    vec2 od = p.xz - vec2(0.0, 6.2);
    float oculusZone = exp(-dot(od, od) * 0.018);
    float floorSoft = mix(0.0, 1.0, smoothstep(0.08, 0.70, p.y));
    vec3 moonLight = albedo * vec3(0.24, 0.42, 0.88) * (0.24 * nightAmt * floorSoft) * mndl * msh;

    // Sky hemisphere ambient (smooth wide radial oculus spill in Nocturne)
    float skyHemi = 0.5 + 0.5 * n.y;
    vec3 ambCol = mix(skyHor * 0.40, skyZen * 1.25, 0.65);
    float insideHall = step(abs(p.x), 10.5) * step(abs(p.z), 15.0);
    float dayAmbient = mix(mix(0.24, 0.070, insideHall), 0.12 + 0.10 * oculusZone, nightAmt);
    vec3 skyAmb = albedo * ambCol * skyHemi * ao * dayAmbient;

    // Warm indirect bounce GI from sunlit floor
    float bounceDir = max(0.0, 0.62 - 0.38 * n.y);
    float sunVisEst = smoothstep(0.0, 0.35, sunDir.y);
    vec3 giBounce = albedo * sunCol * sunPow * 0.008 * bounceDir * ao * sunVisEst * mix(0.20, 0.65 + 0.75 * oculusZone, insideHall);

    return direct + moonLight + skyAmb + giBounce;
}

float raymarch(vec3 ro, vec3 rd, float tMax, out int mat) {
    float t = 0.02;
    mat = MAT_SKY;
    for (int i = 0; i < 120; i++) {
        vec3 p = ro + rd * t;
        float d = map(p, mat);
        if (d < 0.0011 * (1.0 + t * 0.03)) return t;
        t += d * 0.85;
        if (t > tMax) {
            mat = MAT_SKY;
            return tMax;
        }
    }
    mat = MAT_SKY;
    return tMax;
}

float dustMotes(vec3 p, float t) {
    vec3 q = p * 3.8 + vec3(sin(t * 0.15 + p.y), t * 0.18, cos(t * 0.12 + p.x)) * 0.45;
    vec3 id = floor(q);
    vec3 f = fract(q) - 0.5;
    float r = hash13(id);
    if (r < 0.90) return 0.0;
    vec3 off = vec3(hash13(id + 3.1), hash13(id + 5.7), hash13(id + 8.3)) - 0.5;
    float d = length(f - off * 0.55);
    return smoothstep(0.11, 0.02, d) * ((r - 0.90) * 10.0);
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

    vec3 ro, ta;
    float focal;
    getCamera(uTime, ro, ta, focal);

    vec3 fwd = normalize(ta - ro);
    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);
    vec3 rd = normalize(fwd * focal + right * uv.x + up * uv.y);

    vec3 sunDir, sunCol, skyZen, skyHor;
    float sunPow, nightAmt;
    getSun(uTime, sunDir, sunCol, sunPow, skyZen, skyHor, nightAmt);

    int mat;
    float tMax = 135.0;
    float tHit = raymarch(ro, rd, tMax, mat);

    vec3 col = vec3(0.0);
    if (mat == MAT_SKY) {
        col = evalSky(rd, sunDir, sunCol, sunPow, skyZen, skyHor, nightAmt, uTime, true);
    } else if (mat == MAT_WATER) {
        vec3 wp = ro + rd * tHit;
        float r1 = sin(wp.x * 18.0 + wp.z * 9.0 + uTime * 1.4) * 0.00042;
        float r2 = sin(length(wp.xz - vec2(0.0, 6.2)) * 22.0 - uTime * 1.8) * 0.00035;
        vec3 wn = normalize(vec3(r1, 1.0, r2));
        vec3 rrd = reflect(rd, wn);
        int rmat;
        float rt = raymarch(wp + wn * 0.025, rrd, 75.0, rmat);
        vec3 reflCol;
        if (rmat == MAT_SKY) {
            reflCol = evalSky(rrd, sunDir, sunCol, sunPow, skyZen, skyHor, nightAmt, uTime, true);
        } else {
            vec3 rp = wp + wn * 0.025 + rrd * rt;
            vec3 rn = calcNormal(rp);
            reflCol = shadeSurface(rp, rn, rrd, rmat, sunDir, sunCol, sunPow, skyZen, skyHor, nightAmt, uTime);
        }
        float fresnel = 0.24 + 0.76 * pow(1.0 - max(dot(-rd, wn), 0.0), 3.6);
        float wSh = (sunPow > 0.01) ? softShadow(wp + vec3(0.0, 0.03, 0.0), sunDir, 0.05, 36.0, 14.0) : 0.0;
        vec3 basinFloor = vec3(0.005, 0.009, 0.015) + sunCol * sunPow * 0.010 * wSh * max(sunDir.y, 0.0);
        col = mix(basinFloor, reflCol, fresnel);
    } else {
        vec3 hp = ro + rd * tHit;
        vec3 hn = calcNormal(hp);
        col = shadeSurface(hp, hn, rd, mat, sunDir, sunCol, sunPow, skyZen, skyHor, nightAmt, uTime);
    }

    if (mat != MAT_SKY) {
        float fogDist = max(tHit - 20.0, 0.0);
        float fogAmt = 1.0 - exp(-fogDist * mix(0.0075, 0.0025, nightAmt));
        vec3 fogCol = mix(skyHor, sunCol * 0.65 + skyHor * 0.35, pow(max(dot(rd, sunDir), 0.0), 5.0) * (1.0 - nightAmt));
        col = mix(col, fogCol, fogAmt * 0.55);
    }

    // ---- FIXED-STEP JITTERED VOLUMETRIC GOD-RAYS (ZERO tHit CONTOUR RINGING!) ----
    vec3 vol = vec3(0.0);
    if (sunPow > 0.05 || nightAmt > 0.05) {
        float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

        float cosTheta = dot(rd, sunDir);
        float g1 = 0.68, g2 = 0.22;
        float hg1 = (1.0 - g1 * g1) / (4.0 * 3.14159 * pow(max(1.0 + g1 * g1 - 2.0 * g1 * cosTheta, 0.05), 1.5));
        float hg2 = (1.0 - g2 * g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 * g2 - 2.0 * g2 * cosTheta, 0.05), 1.5));
        float phase = 0.14 + 0.58 * hg1 + 0.40 * hg2;

        const int VSTEPS = 56;
        const float STEP_LEN = 0.72; // Fixed world step -> samples never stretch with wall tHit!
        for (int i = 0; i < VSTEPS; i++) {
            float tStart = float(i) * STEP_LEN;
            if (tStart >= tHit) break;
            float tEnd = min(tStart + STEP_LEN, tHit);
            float dt = tEnd - tStart;
            float tv = tStart + ign * dt;

            vec3 vp = ro + rd * tv;
            float inside = step(abs(vp.x), 11.0) * step(abs(vp.z), 15.8) * step(vp.y, 10.6);
            float dens = mix(exp(-max(vp.y, 0.0) * 0.15) * 0.22, 1.0, inside) * (1.0 - 0.14 * smoothstep(2.0, 10.0, vp.y));

            if (sunPow > 0.05) {
                float vis = volShadow(vp, sunDir);
                if (vis > 0.01) {
                    float dust = (inside > 0.5 && tv < 26.0) ? dustMotes(vp, uTime) * 2.4 : 0.0;
                    float gBoost = 1.0 + 0.25 * smoothstep(42.0, 49.0, uTime) * (1.0 - smoothstep(53.0, 57.0, uTime));
                    vol += sunCol * sunPow * (0.026 * phase * gBoost + 0.032 * dust) * dens * vis * dt;
                }
            }
            if (nightAmt > 0.1 && inside > 0.5) {
                vec3 moonDir = normalize(vec3(-0.18, 0.85, 0.48));
                float mvis = volShadow(vp, moonDir);
                vol += vec3(0.04, 0.09, 0.24) * (0.0022 * nightAmt) * mvis * dt;
            }
        }
    }

    outColor = vec4(max(col, 0.0), 1.0);
    outVol = vec4(max(vol, 0.0), clamp(tHit / 80.0, 0.0, 1.0));
}
