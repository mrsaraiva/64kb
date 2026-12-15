in vec2 vUV;
layout(location = 0) out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform int uFrame;
uniform vec3 uCamPos;
uniform vec3 uCamTarget;
uniform float uFocal;
uniform float uWaterY;
uniform vec3 uSunDir;
uniform float uSunElev;
uniform float uFocusDist;
uniform float uCocScale;

float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
}

vec2 minMat(vec2 a, vec2 b) {
    return (a.x < b.x) ? a : b;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float ra, float rb) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - mix(ra, rb, h);
}

float sdEllipsoid(vec3 p, vec3 r) {
    float k0 = length(p / r);
    float k1 = length(p / (r * r));
    return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

vec2 sdBezier(vec3 pos, vec3 A, vec3 B, vec3 C) {
    vec3 a = B - A;
    vec3 b = A - 2.0 * B + C;
    vec3 c = a * 2.0;
    vec3 d = A - pos;
    float kk = 1.0 / max(dot(b, b), 1e-6);
    float kx = kk * dot(a, b);
    float ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0;
    float kz = kk * dot(d, a);
    float p = ky - kx * kx;
    float p3 = p * p * p;
    float q = kx * (2.0 * kx * kx - 3.0 * ky) + kz;
    float h = q * q + 4.0 * p3;
    float res = 0.0;
    float tOut = 0.0;
    if (h >= 0.0) {
        h = sqrt(h);
        vec2 x = (vec2(h, -h) - q) * 0.5;
        vec2 uv = sign(x) * pow(abs(x), vec2(1.0 / 3.0));
        tOut = clamp(uv.x + uv.y - kx, 0.0, 1.0);
        vec3 qv = d + (c + b * tOut) * tOut;
        res = dot(qv, qv);
    } else {
        float z = sqrt(-p);
        float v = acos(clamp(q / (p * z * 2.0), -1.0, 1.0)) / 3.0;
        float m = cos(v);
        float n = sin(v) * 1.732050808;
        vec3 tv = clamp(vec3(m + m, -n - m, n - m) * z - kx, 0.0, 1.0);
        vec3 qx = d + (c + b * tv.x) * tv.x;
        vec3 qy = d + (c + b * tv.y) * tv.y;
        float dx = dot(qx, qx);
        float dy = dot(qy, qy);
        if (dx < dy) { res = dx; tOut = tv.x; }
        else { res = dy; tOut = tv.y; }
    }
    return vec2(sqrt(max(res, 0.0)), tOut);
}

vec3 evalBezier(vec3 A, vec3 B, vec3 C, float t) {
    float u = 1.0 - t;
    return u * u * A + 2.0 * u * t * B + t * t * C;
}

/* --- Estuary Mudbed Terrain with Natural Bank Slope & Tidal Rills --- */
float mudHeight(vec2 xz) {
    float cx = channelX(xz.y);
    float cw = channelWidth(xz.y);
    float dx = xz.x - cx;
    float adx = abs(dx);

    /* Gently sloping muddy estuarine banks with central submerged channel */
    float bank = smoothstep(cw - 0.75, cw + 1.45, adx);
    float h = mix(-0.46, 0.24, bank);

    /* Act I exposed left mudflat shelf sloping naturally down toward tidal pools */
    float shoreZone = smoothstep(-0.8, -3.5, xz.y) * smoothstep(-5.2, -3.6, xz.y);
    float leftShelf = smoothstep(0.35, -0.95, dx) * shoreZone;
    float shelfSlope = mix(-0.18, 0.06, smoothstep(0.25, -1.15, dx));
    h = mix(h, shelfSlope, leftShelf * 0.85);

    /* Dendritic tidal drainage rills & shallow puddles across mudflat */
    float rillMask = smoothstep(-0.35, 0.12, h) * shoreZone;
    float rillWave = sin(xz.y * 5.8 + 3.2 * fbm2(xz * 1.4)) * cos(xz.x * 4.5 + 1.8 * vnoise2(xz * 2.1));
    h -= 0.055 * smoothstep(0.35, 0.92, rillWave) * rillMask;

    /* Act III shallow submerged heron sandbar tucked in sheltered right bend (1.18, 3.35) */
    vec2 hOff = xz - vec2(1.18, 3.35);
    float heronBar = exp(-dot(hOff, hOff) * 1.1);
    h = mix(h, -0.02, heronBar * 0.82);

    /* Multi-scale estuarine silt undulations, pebbles & tidal ripple ridges */
    float undul = (fbm2(xz * 1.15) - 0.5) * 0.14;
    float lumps = (fbm2(xz * 4.2) - 0.5) * 0.028;
    float rip = sin(xz.x * 16.0 + 2.4 * vnoise2(xz * 2.6)) * 0.006 * (1.0 - bank * 0.5);
    h += undul + lumps + rip;

    /* Tiny crab burrow craters on left mudflat */
    if (leftShelf > 0.25) {
        vec2 b1 = xz - vec2(-0.92, -2.82);
        vec2 b2 = xz - vec2(-0.56, -2.52);
        vec2 b3 = xz - vec2(-0.78, -2.28);
        h -= 0.032 * exp(-dot(b1, b1) * 280.0);
        h -= 0.028 * exp(-dot(b2, b2) * 320.0);
        h -= 0.025 * exp(-dot(b3, b3) * 300.0);
    }
    return h;
}

/* --- Organic Red Mangrove Cluster (Gnarled Multi-Limb Crown + Seamless Stilt Lattice) --- */
void addMangroveCluster(vec3 p, vec3 basePos, float seed, int detail, inout vec2 best) {
    float sc = 0.82 + 0.38 * fract(sin(seed * 41.3) * 18291.7);
    vec3 cBound = basePos + vec3(0.0, 1.5 * sc, 0.0);
    if (length(p - cBound) - 3.6 * sc > best.x) return;

    float dTree = 1e6;
    /* Main trunk flares into prop roots smoothly (no blunt hanging sausage tip) */
    vec3 tBot = basePos + vec3(0.0, 0.28 * sc, 0.0);
    vec3 tMid = basePos + vec3(0.22 * sin(seed * 3.1), 1.65 * sc, 0.18 * cos(seed * 2.7));
    vec3 tTop = tMid + vec3(0.45 * cos(seed * 1.9), 1.25 * sc, 0.35 * sin(seed * 4.3));
    vec2 bzT = sdBezier(p, tBot, tMid, tTop);
    float trunkR = mix(0.015, 0.092 * sc, smoothstep(0.0, 0.32, bzT.y)) * mix(1.0, 0.42, bzT.y);
    dTree = min(dTree, bzT.x - trunkR);

    /* Crooked upward-sweeping upper branches tapered cleanly inside canopy */
    vec3 b1End = tMid + vec3(-0.62 * sc * cos(seed * 2.3), 1.08 * sc, 0.48 * sc * sin(seed * 3.7));
    vec3 b2End = tMid + vec3(0.58 * sc * sin(seed * 5.1), 0.92 * sc, -0.50 * sc * cos(seed * 1.3));
    vec2 bzL1 = sdBezier(p, mix(tBot, tMid, 0.72), mix(tMid, b1End, 0.45) + vec3(0.0, 0.14 * sc, 0.0), b1End);
    vec2 bzL2 = sdBezier(p, mix(tBot, tMid, 0.80), mix(tMid, b2End, 0.45) + vec3(0.0, 0.12 * sc, 0.0), b2End);
    dTree = smin(dTree, bzL1.x - mix(0.048, 0.006, bzL1.y), 0.05);
    dTree = smin(dTree, bzL2.x - mix(0.042, 0.006, bzL2.y), 0.05);

    /* Arched Rhizophora prop roots descending seamlessly from trunk */
    int nRoots = detail > 0 ? 6 : 3;
    for (int i = 0; i < 6; ++i) {
        if (i >= nRoots) break;
        float fi = float(i);
        float ang = seed * 6.283 + fi * (6.283 / float(nRoots)) + 0.38 * sin(seed * 11.0 + fi * 4.1);
        float reach = (detail > 0 ? 1.15 : 0.95) * sc + 0.42 * fract(sin(seed * 19.3 + fi * 7.7) * 43758.5);
        vec2 dir = vec2(cos(ang), sin(ang));
        vec3 foot = basePos + vec3(dir.x * reach, -0.42, dir.y * reach);
        float cx = channelX(foot.z);
        if (abs(foot.x - cx) < 0.62) {
            foot.x = cx + sign(basePos.x - cx + 0.001) * 0.68;
        }
        /* Keep Act I foreground crab shelf uncluttered by crossing root feet */
        if (foot.z < -1.8 && foot.x < -0.15 && foot.x > -1.25) {
            foot.x = -1.32;
        }
        float startT = 0.25 + 0.35 * fract(sin(seed * 7.1 + fi * 13.3) * 19283.1);
        vec3 rStart = evalBezier(tBot, tMid, tTop, startT);
        vec3 ctrl = mix(rStart, foot, 0.42) + vec3(dir.x * 0.26, 0.38 * sc, dir.y * 0.26);
        vec2 bzR = sdBezier(p, rStart, ctrl, foot);
        dTree = smin(dTree, bzR.x - mix(0.036, 0.020, bzR.y), 0.045);

        /* Bifurcating secondary prop root on hero trees */
        if (detail > 0 && (i & 1) == 0) {
            vec3 forkStart = evalBezier(rStart, ctrl, foot, 0.46);
            float fAng = ang + 0.45 * (i == 2 ? -1.0 : 1.0);
            vec3 fFoot = forkStart + vec3(cos(fAng) * 0.54, -forkStart.y - 0.42, sin(fAng) * 0.54);
            if (abs(fFoot.x - channelX(fFoot.z)) < 0.64) {
                fFoot.x = channelX(fFoot.z) + sign(basePos.x - channelX(fFoot.z) + 0.001) * 0.70;
            }
            if (fFoot.z < -1.8 && fFoot.x < -0.15 && fFoot.x > -1.25) fFoot.x = -1.35;
            vec3 fCtrl = mix(forkStart, fFoot, 0.45) + vec3(0.0, 0.16, 0.0);
            vec2 bzF = sdBezier(p, forkStart, fCtrl, fFoot);
            dTree = smin(dTree, bzF.x - mix(0.022, 0.013, bzF.y), 0.02);
        }
    }

    /* Curved organic hanging aerial roots anchored strictly inside branches */
    int nAer = detail > 0 ? 3 : 2;
    for (int i = 0; i < 3; ++i) {
        if (i >= nAer) break;
        float fi = float(i);
        vec3 aTop = (i == 0) ? mix(tMid, b1End, 0.55) : ((i == 1) ? mix(tMid, b2End, 0.52) : mix(tMid, tTop, 0.65));
        float aBotY = 0.28 + 0.55 * fract(sin(seed * 17.7 + fi * 9.1) * 7321.9);
        vec3 aMid = mix(aTop, vec3(aTop.x, aBotY, aTop.z), 0.5) + vec3(0.08 * sin(seed + fi * 3.0), 0.0, 0.06 * cos(seed + fi));
        vec3 aBot = vec3(aTop.x + 0.06 * sin(seed * 2.0 + fi), aBotY, aTop.z + 0.05 * cos(seed + fi));
        vec2 bzA = sdBezier(p, aTop, aMid, aBot);
        dTree = min(dTree, bzA.x - mix(0.009, 0.013, bzA.y));
    }

    /* Organic bark fluting, lenticels & fine coastal barnacle belt */
    if (dTree < 0.06) {
        float angP = atan(p.z - basePos.z, p.x - basePos.x);
        float bark = 0.004 * sin(angP * 8.0 + p.y * 5.0) + 0.006 * (vnoise3(p * 15.0) - 0.5);
        float barnZone = smoothstep(0.56, 0.40, p.y) * smoothstep(-0.20, 0.04, p.y);
        float barn = barnZone * 0.006 * smoothstep(0.55, 0.88, vnoise3(p * 85.0));
        dTree += bark - barn;
    }
    best = minMat(best, vec2(dTree, 2.0));

    /* Asymmetric multi-tuft canopy crowns wrapping upper branches with fine serrated leaf rosettes */
    float dCan = sdEllipsoid(p - (tTop + vec3(0.05, 0.04, 0.0)), vec3(1.12, 0.34, 1.02) * sc);
    dCan = min(dCan, sdEllipsoid(p - mix(tMid, b1End, 0.72), vec3(0.95, 0.32, 0.90) * sc));
    dCan = min(dCan, sdEllipsoid(p - mix(tMid, b2End, 0.72), vec3(0.90, 0.30, 0.86) * sc));
    if (dCan < 0.34) {
        float lfMacro = fbm3(p * 3.6 + seed * 5.0);
        float lfLeaf = vnoise3(p * 20.0 + vec3(0.0, uTime * 0.08, 0.0));
        float lfTip = abs(sin(p.x * 26.0 + lfLeaf * 3.0) * cos(p.z * 26.0) * sin(p.y * 30.0));
        dCan += (0.55 - lfMacro) * 0.56 + (0.48 - lfLeaf) * 0.19 + (0.35 - lfTip) * 0.07;
    }
    best = minMat(best, vec2(dCan, 3.0));
}

/* --- Act I: Fiddler Crabs (Chama-mare) --- */
void addFiddlerCrab(vec3 p, vec3 pos, float yaw, float scale, float phase, inout vec2 best) {
    if (length(p - pos) - 0.15 * scale > best.x) return;
    vec3 q = p - pos;
    float c = cos(yaw), s = sin(yaw);
    q.xz = mat2(c, -s, s, c) * q.xz;
    q /= scale;

    float dBody = sdEllipsoid(q - vec3(0.0, 0.016, 0.0), vec3(0.023, 0.011, 0.018));
    float dEyes = sdCapsule(q, vec3(-0.007, 0.024, 0.014), vec3(-0.008, 0.038, 0.016), 0.0020, 0.0023);
    dEyes = min(dEyes, sdCapsule(q, vec3(0.007, 0.024, 0.014), vec3(0.008, 0.038, 0.016), 0.0020, 0.0023));
    dBody = min(dBody, dEyes);

    float dLegs = 1e5;
    for (int side = -1; side <= 1; side += 2) {
        float fs = float(side);
        for (int k = 0; k < 3; ++k) {
            float fk = float(k) - 1.0;
            vec3 hip = vec3(fs * 0.019, 0.013, fk * 0.008);
            vec3 knee = vec3(fs * 0.035, 0.021, fk * 0.014);
            vec3 tip = vec3(fs * 0.043, -0.002, fk * 0.018);
            dLegs = min(dLegs, sdCapsule(q, hip, knee, 0.0024, 0.0018));
            dLegs = min(dLegs, sdCapsule(q, knee, tip, 0.0018, 0.0011));
        }
    }
    best = minMat(best, vec2(min(dBody, dLegs) * scale, 4.0));

    float wave = 0.25 + 0.55 * (0.5 + 0.5 * sin(uTime * 3.6 + phase));
    vec3 cp = q - vec3(0.019, 0.015, 0.015);
    float cw = cos(wave), sw = sin(wave);
    cp.xy = mat2(cw, -sw, sw, cw) * cp.xy;
    float dClaw = sdEllipsoid(cp - vec3(0.016, 0.006, 0.008), vec3(0.019, 0.010, 0.008));
    float dUpF = sdCapsule(cp, vec3(0.027, 0.010, 0.008), vec3(0.050, 0.015 + 0.006 * wave, 0.010), 0.0052, 0.0016);
    float dLoF = sdCapsule(cp, vec3(0.027, 0.002, 0.008), vec3(0.048, -0.004, 0.009), 0.0048, 0.0015);
    dClaw = smin(dClaw, min(dUpF, dLoF), 0.004);
    best = minMat(best, vec2(dClaw * scale, 5.0));
}

/* --- Act III: Sleek Sculpted Great Egret (Garca-branca-grande) --- */
void addGreatEgret(vec3 p, inout vec2 best) {
    /* Tucked inside mangrove cove until Act III reveal (30s..36s) */
    float arrive = smoothstep(30.5, 36.0, uTime);
    if (arrive <= 0.001) return;
    vec3 hPos = mix(vec3(2.55, -0.02, 3.35), vec3(1.18, -0.02, 3.35), arrive);
    if (length(p - (hPos + vec3(0.0, 0.65, 0.0))) - 1.15 > best.x) return;

    vec3 q = p - hPos;
    float yaw = -2.12; /* Clean 3/4 profile separating both slender legs */
    float c = cos(yaw), s = sin(yaw);
    q.xz = mat2(c, -s, s, c) * q.xz;

    float breath = 0.0020 * sin(uTime * 1.4);
    float headTurn = 0.06 * sin(uTime * 0.42);

    /* Staggered ultra-slender dark legs with clean backward tibiotarsus heel */
    vec3 ankleL = vec3(-0.044, 0.43, -0.040);
    vec3 ankleR = vec3( 0.036, 0.42,  0.032);
    float dLegs = sdCapsule(q, vec3(-0.042, -0.05, -0.035), ankleL, 0.0052, 0.0052);
    dLegs = min(dLegs, sdCapsule(q, ankleL, vec3(-0.040, 0.66, 0.005), 0.0058, 0.0095));
    dLegs = min(dLegs, sdCapsule(q, vec3( 0.036, -0.05,  0.028), ankleR, 0.0052, 0.0052));
    dLegs = min(dLegs, sdCapsule(q, ankleR, vec3( 0.036, 0.66, 0.048), 0.0058, 0.0095));
    best = minMat(best, vec2(dLegs, 7.0));

    /* Sleek streamlined torso merging tangentially with lower neck (zero shelf step) */
    vec3 bq = q - vec3(0.0, 0.70 + breath, -0.045);
    float bt = 0.32; /* 18 deg graceful poise */
    float cb = cos(bt), sb = sin(bt);
    bq.yz = mat2(cb, -sb, sb, cb) * bq.yz;
    float dTorso = sdEllipsoid(bq, vec3(0.058, 0.066 + breath, 0.175));

    /* Sleek unified tapered tail & drooping aigrette tip (zero fork) */
    float dTail = sdCapsule(bq, vec3(0.0, 0.004, -0.11), vec3(0.0, -0.042, -0.22), 0.032, 0.008);
    dTorso = smin(dTorso, dTail, 0.024);
    vec2 bzP1 = sdBezier(bq, vec3(0.0, 0.010, -0.12), vec3(0.0, -0.036, -0.21), vec3(0.0, -0.068, -0.25));
    dTorso = smin(dTorso, bzP1.x - mix(0.016, 0.002, bzP1.y), 0.026);

    float dThigh = smin(sdCapsule(q, vec3(-0.040, 0.61, 0.005), vec3(-0.034, 0.69, 0.000), 0.015, 0.024),
                        sdCapsule(q, vec3( 0.036, 0.61, 0.045), vec3( 0.032, 0.69, 0.032), 0.015, 0.024), 0.01);
    dTorso = smin(dTorso, dThigh, 0.02);

    /* C1-continuous S-curved neck (n2 midpoint ensures zero tangent kink) */
    vec3 n0 = vec3(0.0, 0.72, 0.11);
    vec3 n1 = vec3(0.0, 0.86, 0.05);
    vec3 n3 = vec3(headTurn * 0.10, 1.12, 0.09);
    vec3 n2 = 0.5 * (n1 + n3);
    vec3 n4 = vec3(headTurn * 0.16, 1.24, 0.14);
    vec2 bzN1 = sdBezier(q, n0, n1, n2);
    vec2 bzN2 = sdBezier(q, n2, n3, n4);
    float dNeck1 = bzN1.x - mix(0.044, 0.018, bzN1.y);
    float dNeck2 = bzN2.x - mix(0.018, 0.015, bzN2.y);
    float dPlumage = smin(dTorso, min(dNeck1, dNeck2), 0.052);

    vec3 hq = q - n4;
    float ch = cos(headTurn), sh = sin(headTurn);
    hq.xz = mat2(ch, -sh, sh, ch) * hq.xz;
    float dHead = sdEllipsoid(hq - vec3(0.0, 0.004, 0.018), vec3(0.018, 0.019, 0.040));
    dPlumage = smin(dPlumage, dHead, 0.014);
    if (dPlumage < 0.022) {
        float wingMask = smoothstep(0.015, 0.045, abs(bq.x)) * smoothstep(0.05, -0.15, bq.z);
        float scallop = sin(bq.z * 62.0 + abs(bq.x) * 45.0) * 0.0014 * wingMask;
        dPlumage += scallop + 0.0014 * (vnoise3(q * 65.0) - 0.5);
    }
    best = minMat(best, vec2(dPlumage, 6.0));

    float dBeak = sdCapsule(hq, vec3(0.0, 0.001, 0.042), vec3(0.0, -0.007, 0.185), 0.0095, 0.0010);
    best = minMat(best, vec2(dBeak, 8.0));

    float dEye = length(hq - vec3(-0.015, 0.009, 0.032)) - 0.0038;
    dEye = min(dEye, length(hq - vec3(0.015, 0.009, 0.032)) - 0.0038);
    best = minMat(best, vec2(dEye, 9.0));
}

/* --- Complete Scene SDF --- */
vec2 mapScene(vec3 p) {
    float dMud = (p.y - mudHeight(p.xz)) * 0.68;
    vec2 best = vec2(dMud, 1.0);

    /* Overhanging upward-curved mangrove bough anchored at Hero L2 trunk */
    if (p.z > -0.6 && p.z < 3.4 && p.x < 0.1 && p.y > 0.5) {
        vec2 bzB = sdBezier(p, vec3(-1.63, 1.45, 1.00), vec3(-1.12, 1.88, 1.12), vec3(-0.56, 2.24, 1.24));
        best = minMat(best, vec2(bzB.x - mix(0.044, 0.008, bzB.y), 2.0));
        vec2 bzA = sdBezier(p, vec3(-0.88, 1.98, 1.16), vec3(-0.84, 1.38, 1.18), vec3(-0.89, 0.72, 1.15));
        best = minMat(best, vec2(bzA.x - mix(0.008, 0.011, bzA.y), 2.0));
        float dLeaf = sdEllipsoid(p - vec3(-0.74, 2.26, 1.22), vec3(0.66, 0.25, 0.54));
        if (dLeaf < 0.26) dLeaf += (0.56 - fbm3(p * 4.2)) * 0.36 + (0.48 - vnoise3(p * 18.0)) * 0.15;
        best = minMat(best, vec2(dLeaf, 3.0));
    }

    /* Hero Mangrove Clusters framing all 4 acts cleanly (R3 cleared from heron beak line) */
    if (p.z < 11.5 && abs(p.x) < 6.4) {
        addMangroveCluster(p, vec3(-1.75, 0.0, -1.90), 1.37, 1, best);
        addMangroveCluster(p, vec3( 1.95, 0.0, -1.15), 2.84, 1, best);
        addMangroveCluster(p, vec3(-1.72, 0.0,  0.95), 4.19, 1, best);
        addMangroveCluster(p, vec3( 2.35, 0.0,  0.72), 5.61, 1, best);
        addMangroveCluster(p, vec3(-1.85, 0.0,  6.20), 7.23, 1, best);
        addMangroveCluster(p, vec3( 3.55, 0.0,  5.85), 8.91, 1, best);
    }

    /* Background riverbank mangrove forest */
    float cx = channelX(p.z);
    float cw = channelWidth(p.z);
    if (abs(p.x - cx) > cw - 1.65 && p.z > -3.0 && p.z < 42.0 && p.y < 5.4) {
        const float cellSz = 2.95;
        vec2 id = floor(p.xz / cellSz);
        for (int iz = 0; iz <= 1; ++iz) {
            for (int ix = 0; ix <= 1; ++ix) {
                vec2 cid = id + vec2(float(ix) - 0.5, float(iz) - 0.5);
                vec2 rnd = hash22(cid);
                vec2 tp = (cid + 0.22 + 0.56 * rnd) * cellSz;
                if (tp.y < 7.2 && abs(tp.x) < 3.4) continue;
                if (abs(tp.x - channelX(tp.y)) < channelWidth(tp.y) - 0.15) continue;
                addMangroveCluster(p, vec3(tp.x, 0.0, tp.y), rnd.x * 13.7 + rnd.y * 5.1, 0, best);
            }
        }
    }

    /* Act I Fiddler Crabs along sloping left mudflat shore */
    if (uTime < 22.0 && p.z < -1.5 && p.z > -3.6 && p.y < 0.45) {
        addFiddlerCrab(p, vec3(-0.62, mudHeight(vec2(-0.62, -2.85)), -2.85),  0.35, 1.25, 0.2, best);
        addFiddlerCrab(p, vec3(-0.92, mudHeight(vec2(-0.92, -2.62)), -2.62), -0.55, 1.15, 1.9, best);
        addFiddlerCrab(p, vec3(-0.72, mudHeight(vec2(-0.72, -2.44)), -2.44),  0.85, 1.05, 3.4, best);
        addFiddlerCrab(p, vec3(-0.84, mudHeight(vec2(-0.84, -2.24)), -2.24), -0.15, 1.10, 4.7, best);
    }

    /* Great Egret */
    addGreatEgret(p, best);

    return best;
}

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.0020, -0.0020);
    return normalize(
        e.xyy * mapScene(p + e.xyy).x +
        e.yyx * mapScene(p + e.yyx).x +
        e.yxy * mapScene(p + e.yxy).x +
        e.xxx * mapScene(p + e.xxx).x
    );
}

float calcShadow(vec3 ro, vec3 rd) {
    float res = 1.0;
    float t = 0.03;
    for (int i = 0; i < 24; ++i) {
        float h = mapScene(ro + rd * t).x;
        res = min(res, 10.0 * h / t);
        if (res < 0.02 || t > 10.0) break;
        t += clamp(h, 0.03, 0.45);
    }
    return clamp(res, 0.04, 1.0);
}

float calcAO(vec3 p, vec3 n) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 4; ++i) {
        float h = 0.02 + 0.08 * float(i);
        float d = mapScene(p + n * h).x;
        occ += (h - d) * sca;
        sca *= 0.58;
    }
    return clamp(1.0 - 2.7 * occ, 0.06, 1.0);
}

float waterHeight(vec2 xz, float time, float waterY) {
    float w = 0.0;
    w += 0.0020 * sin(dot(xz, vec2(4.2, 6.8)) - time * 1.9);
    w += 0.0015 * sin(dot(xz, vec2(-5.7, 4.1)) + time * 1.5);
    w += 0.0010 * sin(dot(xz, vec2(11.3, -8.5)) - time * 2.6);
    w += 0.0006 * (vnoise2(xz * 4.8 + vec2(0.0, time * 0.45)) - 0.5);

    /* Expanding concentric ripples around the Great Egret's legs */
    float dHeron = length(xz - vec2(1.18, 3.35));
    float cycle = mod(time, 4.2);
    float ringR = cycle * 0.46;
    float ringEnv = exp(-14.0 * abs(dHeron - ringR)) * exp(-1.1 * dHeron) * (1.0 - cycle / 4.2);
    w += 0.0040 * sin(34.0 * dHeron - time * 7.0) * ringEnv;

    /* Drip ripples beneath canopy in Act II */
    float dDrop1 = length(xz - vec2(-0.55, 0.35));
    float cy1 = mod(time + 1.3, 2.8);
    w += 0.0030 * sin(38.0 * dDrop1 - time * 8.0) * exp(-18.0 * abs(dDrop1 - cy1 * 0.45)) * exp(-2.0 * dDrop1);

    float depth = max(waterY - mudHeight(xz), 0.0);
    return waterY + w * smoothstep(0.0, 0.05, depth);
}

vec3 waterNormal(vec2 xz, float time, float waterY) {
    float e = 0.012;
    float hc = waterHeight(xz, time, waterY);
    float hx = waterHeight(xz + vec2(e, 0.0), time, waterY);
    float hz = waterHeight(xz + vec2(0.0, e), time, waterY);
    return normalize(vec3(hc - hx, e * 1.15, hc - hz));
}

vec3 shadeSolid(vec3 p, vec3 n, vec3 rd, float matID, float tHit) {
    vec3 sunCol, skyFill, horizonCol, zenithCol;
    getAtmosphere(uSunElev, sunCol, skyFill, horizonCol, zenithCol);

    vec3 albedo = vec3(0.15);
    float rough = 0.7;
    float specAmt = 0.25;
    float sss = 0.0;

    if (matID < 1.5) {
        /* Rich wet estuarine silt mudflat with fallen leaf detritus & organic grain */
        float n1 = fbm2(p.xz * 4.2);
        float n2 = vnoise2(p.xz * 22.0);
        float grit = vnoise2(p.xz * 65.0);
        albedo = mix(vec3(0.022, 0.016, 0.012), vec3(0.056, 0.039, 0.025), n1);
        /* Occasional fallen yellowing mangrove leaf patches on mud */
        float leafPatch = smoothstep(0.76, 0.88, vnoise2(p.xz * 9.5 + 3.1));
        albedo = mix(albedo, vec3(0.11, 0.085, 0.022), leafPatch * 0.55);
        albedo *= 0.82 + 0.35 * grit;

        float wet = smoothstep(uWaterY + 0.20, uWaterY - 0.01, p.y);
        albedo *= mix(1.0, 0.44, wet);
        rough = mix(0.42, 0.045, wet);
        specAmt = mix(0.35, 1.55, wet);
        /* Multi-scale silt micro-bump */
        vec2 g1 = vec2(vnoise2(p.xz * 34.0 + vec2(0.008, 0.0)) - vnoise2(p.xz * 34.0),
                       vnoise2(p.xz * 34.0 + vec2(0.0, 0.008)) - vnoise2(p.xz * 34.0));
        vec2 g2 = vec2(vnoise2(p.xz * 82.0 + vec2(0.004, 0.0)) - vnoise2(p.xz * 82.0),
                       vnoise2(p.xz * 82.0 + vec2(0.0, 0.004)) - vnoise2(p.xz * 82.0));
        n = normalize(n - vec3(g1.x * 2.2 + g2.x * 1.4, 0.0, g1.y * 2.2 + g2.y * 1.4));
        /* Micro-puddles on wet mud surface */
        if (n2 > 0.66 && wet > 0.5) { rough = 0.02; specAmt = 1.8; }
    } else if (matID < 2.5) {
        /* Mangrove bark, reddish-cinnamon undertone, mossy biofilm & barnacle belt */
        float bNoise = fbm3(p * vec3(4.5, 1.8, 4.5));
        vec3 dryBark = mix(vec3(0.085, 0.064, 0.052), vec3(0.14, 0.078, 0.054), bNoise);
        float mossZone = smoothstep(0.68, 0.46, p.y) * smoothstep(0.08, 0.34, p.y);
        albedo = mix(dryBark, vec3(0.048, 0.075, 0.024), mossZone * smoothstep(0.35, 0.72, bNoise) * 0.78);
        float barnZone = smoothstep(0.56, 0.42, p.y) * smoothstep(-0.18, 0.04, p.y);
        float barnMask = barnZone * smoothstep(0.56, 0.78, vnoise3(p * 85.0));
        albedo = mix(albedo, vec3(0.24, 0.22, 0.19), barnMask);
        float wetRoot = smoothstep(max(uWaterY, 0.14) + 0.18, uWaterY - 0.02, p.y);
        albedo *= mix(1.0, 0.48, wetRoot);
        rough = mix(0.75, 0.10, wetRoot);
        specAmt = mix(0.18, 1.05, wetRoot);
    } else if (matID < 3.5) {
        float lf = vnoise3(p * 16.0);
        float lf2 = vnoise3(p * 34.0);
        albedo = mix(vec3(0.012, 0.030, 0.011), vec3(0.034, 0.064, 0.016), lf);
        albedo *= 0.72 + 0.56 * lf2;
        n = normalize(n + vec3(lf2 - 0.5, (lf - 0.5) * 0.6, vnoise3(p * 34.0 + 3.7) - 0.5) * 0.55);
        rough = 0.44;
        specAmt = 0.30;
        sss = 0.45 * smoothstep(-0.15, 0.45, n.y + 0.3);
    } else if (matID < 4.5) {
        albedo = vec3(0.045, 0.028, 0.036);
        rough = 0.15;
        specAmt = 1.2;
    } else if (matID < 5.5) {
        float grad = smoothstep(0.0, 0.04, fract(p.y * 8.0));
        albedo = mix(vec3(0.86, 0.22, 0.05), vec3(0.96, 0.62, 0.36), 0.32 + 0.32 * grad);
        rough = 0.20;
        specAmt = 0.95;
    } else if (matID < 6.5) {
        float micro = vnoise3(p * 55.0);
        albedo = mix(vec3(0.84, 0.85, 0.88), vec3(0.96, 0.95, 0.94), micro);
        rough = 0.60;
        specAmt = 0.26;
        sss = 0.38;
    } else if (matID < 7.5) {
        albedo = vec3(0.020, 0.022, 0.026);
        rough = 0.14;
        specAmt = 0.95;
    } else if (matID < 8.5) {
        albedo = vec3(0.84, 0.50, 0.07);
        rough = 0.22;
        specAmt = 0.90;
    } else {
        albedo = vec3(0.008, 0.008, 0.010);
        rough = 0.04;
        specAmt = 1.6;
    }

    float ao = calcAO(p, n);
    float sh = calcShadow(p + n * 0.008, uSunDir);
    float ndl = max(dot(n, uSunDir), 0.0);
    float wrapNdl = max((dot(n, uSunDir) + 0.42) / 1.42, 0.0);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);

    vec3 hVec = normalize(uSunDir - rd);
    float specPow = mix(140.0, 8.0, rough);
    float spec = pow(max(dot(n, hVec), 0.0), specPow) * specAmt * (0.20 + 0.80 * sh);

    float hemi = 0.5 + 0.5 * n.y;
    vec3 amb = mix(horizonCol * 0.10, skyFill * 0.88, hemi) * ao;
    vec3 direct = sunCol * (matID > 5.5 && matID < 6.5 ? wrapNdl : ndl) * sh;
    vec3 col = albedo * (amb + direct) + sunCol * spec * mix(vec3(1.0), albedo, 0.25);

    if (sss > 0.0) {
        float backSun = pow(max(dot(rd, uSunDir), 0.0), 3.0);
        if (matID < 3.5) {
            /* Only sunlit leaf rims glow warm olive-amber; undersides stay lush dark green */
            col += sss * vec3(0.26, 0.36, 0.05) * sunCol * (0.02 + 0.55 * backSun) * (0.15 + 0.85 * sh);
        } else {
            col += sss * vec3(0.95, 0.52, 0.32) * sunCol * (0.08 + 0.45 * backSun) * (0.3 + 0.7 * sh);
            col += fres * (sunCol * 0.34 * max(dot(n, uSunDir) + 0.3, 0.0) + skyFill * 0.55) * ao;
        }
    } else {
        col += fres * mix(skyFill, horizonCol, 0.32) * (1.0 - rough) * 0.58 * ao;
    }

    vec3 fogCol = mix(skyFill * 0.78, horizonCol * 0.66, 0.50 + 0.50 * pow(max(dot(rd, uSunDir), 0.0), 3.0));
    float fog = 1.0 - exp(-tHit * 0.024);
    return mix(col, fogCol, fog);
}

vec2 marchRay(vec3 ro, vec3 rd, float tMax, int steps) {
    float t = 0.015;
    float matID = -1.0;
    for (int i = 0; i < 112; ++i) {
        if (i >= steps) break;
        vec3 p = ro + rd * t;
        if (p.y > 5.5 && rd.y > 0.0) break;
        vec2 h = mapScene(p);
        if (h.x < 0.0012 * (1.0 + t * 0.35)) {
            matID = h.y;
            break;
        }
        t += h.x * 0.88;
        if (t > tMax) break;
    }
    return vec2(t, matID);
}

/* --- Bioluminescent Fireflies with Energy-Conserving Bokeh --- */
vec3 evalFireflies(vec3 ro, vec3 rd, float tMax) {
    float actVis = smoothstep(32.5, 41.5, uTime) * smoothstep(71.2, 68.0, uTime);
    if (actVis <= 0.001) return vec3(0.0);
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 18; ++i) {
        float fi = float(i);
        float z = 4.6 + 13.0 * hash12(vec2(fi, 1.3));
        float cx = channelX(z);
        float cw = channelWidth(z);
        float side = ((i & 1) == 0) ? -1.0 : 1.0;
        /* Hover near mangrove banks & prop roots rather than open middle channel */
        float bankOff = cw * (0.58 + 0.42 * hash12(vec2(fi, 4.7)));
        vec3 fp = vec3(
            cx + side * bankOff + 0.35 * sin(uTime * (0.28 + 0.04 * fi) + fi * 2.1),
            max(uWaterY, 0.25) + 0.14 + 0.68 * hash12(vec2(fi, 7.9)) + 0.10 * sin(uTime * 0.55 + fi * 1.7),
            z + 0.4 * cos(uTime * 0.23 + fi * 3.1)
        );
        float proj = dot(fp - ro, rd);
        if (proj > 2.0 && proj < tMax) {
            float nearFade = smoothstep(2.0, 3.6, proj);
            float d = length(ro + rd * proj - fp);
            float pulse = pow(0.5 + 0.5 * sin(uTime * (1.4 + 0.2 * fract(fi * 0.37)) + fi * 5.2), 3.0);
            float bright = (0.14 + 0.86 * pulse) * actVis * nearFade;
            float coc = clamp(abs(proj - uFocusDist) * uCocScale * 0.45, 0.0, 0.040);
            float rad = 0.013 + coc;
            float normE = 0.013 / rad;
            float areaE = normE * normE;
            float core = exp(-(d * d) / (rad * rad * 1.35)) * areaE;
            float halo = exp(-d / (rad * 2.4)) * 0.042 * normE;
            glow += vec3(0.68, 1.0, 0.22) * (core * 4.2 + halo) * bright;
        }
    }
    return glow;
}

void main() {
    vec3 rd;
    getCameraRay(vUV, uRes, uCamPos, uCamTarget, uFocal, rd);

    vec2 hit = marchRay(uCamPos, rd, 44.0, 108);
    float tSolid = hit.x;
    float matID = hit.y;

    float tW = 1e6;
    if (rd.y < -1e-4) {
        tW = (uWaterY - uCamPos.y) / rd.y;
        if (tW > 0.0 && tW < 42.0) {
            for (int r = 0; r < 3; ++r) {
                vec3 pw = uCamPos + rd * tW;
                float wh = waterHeight(pw.xz, uTime, uWaterY);
                tW += (wh - pw.y) / rd.y;
            }
        } else {
            tW = 1e6;
        }
    }

    vec3 col = vec3(0.0);
    float tPrimary = 85.0;

    if (tW < tSolid && tW < 42.0) {
        tPrimary = tW;
        vec3 pw = uCamPos + rd * tW;
        vec3 nw = waterNormal(pw.xz, uTime, uWaterY);

        vec3 rr = reflect(rd, nw);
        if (rr.y < 0.01) rr.y = abs(rr.y) + 0.01;
        vec2 rHit = marchRay(pw + vec3(0.0, 0.004, 0.0), rr, 32.0, 52);
        vec3 reflCol;
        if (rHit.y > 0.0) {
            vec3 rp = pw + vec3(0.0, 0.004, 0.0) + rr * rHit.x;
            reflCol = shadeSolid(rp, calcNormal(rp), rr, rHit.y, rHit.x);
        } else {
            reflCol = evalSky(rr, uSunDir, uSunElev, uTime);
        }
        reflCol += evalFireflies(pw + vec3(0.0, 0.004, 0.0), rr, (rHit.y > 0.0) ? rHit.x : 32.0);

        vec3 sunCol, skyFill, horizonCol, zenithCol;
        getAtmosphere(uSunElev, sunCol, skyFill, horizonCol, zenithCol);
        float dSub = (matID > 0.0) ? max(tSolid - tW, 0.0) : 1.5;
        vec3 subCol = vec3(0.015, 0.010, 0.006);
        if (matID > 0.0) {
            vec3 ps = uCamPos + rd * tSolid;
            vec3 ns = calcNormal(ps);
            subCol = shadeSolid(ps, ns, rd, matID, tSolid);
        }
        vec3 tannin = exp(-vec3(1.25, 2.35, 4.65) * dSub * 1.45);
        vec3 siltScatter = vec3(0.036, 0.020, 0.008) * (sunCol * 0.40 + skyFill * 0.55);
        vec3 refrCol = mix(siltScatter, subCol, tannin);

        float fres = 0.025 + 0.975 * pow(1.0 - max(dot(-rd, nw), 0.0), 5.0);
        col = mix(refrCol, reflCol, fres);

        vec3 halfW = normalize(uSunDir - rd);
        float glint = pow(max(dot(nw, halfW), 0.0), 220.0) * smoothstep(-2.0, 3.0, uSunElev);
        float sunVis = calcShadow(pw + vec3(0.0, 0.02, 0.0), uSunDir);
        col += sunCol * glint * sunVis * 2.2;

        vec3 fogCol = mix(skyFill * 0.78, horizonCol * 0.66, 0.50 + 0.50 * pow(max(dot(rd, uSunDir), 0.0), 3.0));
        col = mix(col, fogCol, 1.0 - exp(-tW * 0.024));
        col += evalFireflies(uCamPos, rd, tW);
    } else if (matID > 0.0) {
        tPrimary = tSolid;
        vec3 ps = uCamPos + rd * tSolid;
        vec3 ns = calcNormal(ps);
        col = shadeSolid(ps, ns, rd, matID, tSolid);
        col += evalFireflies(uCamPos, rd, tSolid);
    } else {
        tPrimary = 85.0;
        col = evalSky(rd, uSunDir, uSunElev, uTime);
        col += evalFireflies(uCamPos, rd, 40.0);
    }

    fragColor = vec4(max(col, vec3(0.0)), tPrimary);
}
