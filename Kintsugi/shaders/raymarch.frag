#version 450 core
layout(location = 0) in vec2 vUV;
layout(location = 0) out vec4 oColor;
layout(location = 1) out float oDist;

layout(std140, binding = 0) uniform SceneUBO {
    vec4 uTime;
    vec4 uCamPos;
    vec4 uCamFwd;
    vec4 uCamRight;
    vec4 uCamUp;
    vec4 uFX;
    vec4 uShardPos[32];
    vec4 uShardQuat[32];
    vec4 uShardSeed[32];
    vec4 uShardCom[32];
    ivec4 uShardNbrs[96];
    vec4 uFilA[24];
    vec4 uFilB[24];
};

const float PI = 3.14159265;

float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}

vec3 hash33(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
             dot(p, vec3(269.5, 183.3, 246.1)),
             dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453);
}

float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i + vec3(0,0,0));
    float n100 = hash13(i + vec3(1,0,0));
    float n010 = hash13(i + vec3(0,1,0));
    float n110 = hash13(i + vec3(1,1,0));
    float n001 = hash13(i + vec3(0,0,1));
    float n101 = hash13(i + vec3(1,0,1));
    float n011 = hash13(i + vec3(0,1,1));
    float n111 = hash13(i + vec3(1,1,1));
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
               mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}

float fbm3(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise3(p);
        p = p * 2.03 + vec3(17.1, 31.7, 11.3);
        a *= 0.5;
    }
    return v;
}

float cellPits(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float d1 = 8.0;
    for (int z = -1; z <= 1; z++)
    for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
        vec3 g = vec3(x, y, z);
        vec3 o = hash33(i + g);
        vec3 r = g + o - f;
        float d = dot(r, r);
        d1 = min(d1, d);
    }
    return sqrt(d1);
}

float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

vec3 qrotInv(vec4 q, vec3 v) {
    vec3 u = -q.xyz;
    vec3 uv = cross(u, v);
    vec3 uuv = cross(u, uv);
    return v + 2.0 * (q.w * uv + uuv);
}

vec3 qrot(vec4 q, vec3 v) {
    vec3 u = q.xyz;
    vec3 uv = cross(u, v);
    vec3 uuv = cross(u, uv);
    return v + 2.0 * (q.w * uv + uuv);
}

float sdSegTaper2D(vec2 p, vec2 a, float ta, vec2 b, float tb) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
    return length(pa - ba * h) - mix(ta, tb, h);
}

float sdBowlProfile(vec3 q) {
    float r = length(q.xz);
    float ang = atan(q.z, q.x);
    float rWarp = 1.0 + 0.018 * sin(2.0 * ang + 0.6) + 0.010 * cos(3.0 * ang - 1.1);
    float yLip = 0.016 * sin(3.0 * ang + 0.4) + 0.008 * cos(5.0 * ang - 0.8);
    vec2 p2 = vec2(r / rWarp, q.y - yLip * smoothstep(0.45, 0.86, q.y));

    const vec2 P[6] = vec2[6](
        vec2(0.000, 0.110), vec2(0.250, 0.120), vec2(0.485, 0.215),
        vec2(0.695, 0.425), vec2(0.765, 0.655), vec2(0.735, 0.845)
    );
    const float T[6] = float[6](0.042, 0.040, 0.036, 0.033, 0.030, 0.025);

    float d = sdSegTaper2D(p2, P[0], T[0], P[1], T[1]);
    for (int i = 1; i < 5; i++) {
        d = smin(d, sdSegTaper2D(p2, P[i], T[i], P[i + 1], T[i + 1]), 0.048);
    }
    float dk = sdSegTaper2D(p2, vec2(0.300, 0.082), 0.030, vec2(0.300, 0.028), 0.028);
    d = smin(d, dk, 0.020);
    return max(d, -q.y);
}

vec3 crackWarp(vec3 q) {
    return 0.038 * vec3(
        sin(q.y * 7.3 + q.z * 6.1) + 0.45 * cos(q.x * 13.7 - q.y * 11.3),
        sin(q.z * 8.1 - q.x * 5.7) + 0.45 * cos(q.y * 12.9 + q.z * 10.7),
        sin(q.x * 6.7 + q.y * 7.9) + 0.45 * cos(q.z * 14.3 - q.x * 9.9)
    );
}

float sdShardCell(int id, vec3 q, out int bestNbr) {
    vec3 qw = q + crackWarp(q);
    vec3 s0 = uShardSeed[id].xyz;
    float dCell = -1e5;
    bestNbr = -1;
    for (int b = 0; b < 3; b++) {
        ivec4 n4 = uShardNbrs[id * 3 + b];
        for (int k = 0; k < 4; k++) {
            int j = n4[k];
            if (j < 0) continue;
            vec3 sj = uShardSeed[j].xyz;
            vec3 dif = sj - s0;
            float invL = inversesqrt(max(dot(dif, dif), 1e-8));
            vec3 n = dif * invL;
            vec3 mid = 0.5 * (s0 + sj);
            float dp = dot(qw - mid, n) * 0.72;
            if (dp > dCell) {
                dCell = dp;
                bestNbr = j;
            }
        }
    }
    return dCell;
}

float seamDistIntact(vec3 q, out int id1, out int id2) {
    vec3 qw = q + crackWarp(q);
    float d1 = 1e9, d2 = 1e9;
    id1 = 0; id2 = 1;
    for (int i = 0; i < 28; i++) {
        vec3 d = qw - uShardSeed[i].xyz;
        float dd = dot(d, d);
        if (dd < d1) {
            d2 = d1; id2 = id1;
            d1 = dd; id1 = i;
        } else if (dd < d2) {
            d2 = dd; id2 = i;
        }
    }
    vec3 s1 = uShardSeed[id1].xyz;
    vec3 s2 = uShardSeed[id2].xyz;
    vec3 n = normalize(s2 - s1);
    return abs(dot(qw - 0.5 * (s1 + s2), n)) * 0.72;
}

float sdPedestal(vec3 p) {
    /* Shou Sugi Ban circular charred cedar plinth + chamfered top edge */
    vec2 q = vec2(length(p.xz) - 1.02, abs(p.y + 0.18) - 0.165);
    float dCyl = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.015;
    return dCyl;
}

float sdFilament(vec3 p, int k, out float uOut) {
    vec3 a = uFilA[k].xyz;
    vec3 b = uFilB[k].xyz;
    vec3 ab = b - a;
    float len2 = dot(ab, ab);
    float h = clamp(dot(p - a, ab) / max(len2, 1e-6), 0.0, 1.0);
    uOut = h;
    float sag = uFilB[k].w;
    /* Catenary sag + slow golden magnetic pulse wave */
    float wave = 0.008 * sin(h * 12.0 - uTime.x * 3.8 + float(k) * 1.7) * sin(h * PI);
    vec3 midPt = mix(a, b, h) - vec3(0.0, 4.0 * sag * h * (1.0 - h), 0.0)
               + vec3(wave, 0.0, -wave * 0.7);
    /* Tapered molten thread with pulsing liquid gold beads */
    float bead = 0.0065 * pow(max(0.0, sin(h * 16.0 - uTime.x * 4.2 + float(k))), 4.0);
    float rad = (0.011 + 0.007 * pow(1.0 - 2.0 * abs(h - 0.5), 2.0) + bead) * smoothstep(0.0, 0.25, uFilA[k].w);
    return (length(p - midPt) - rad) * 0.72;
}

/* Ray-sphere intersection test returning tEnter (or -1 if miss) */
bool raySphere(vec3 ro, vec3 rd, vec3 c, float r, out float t0, out float t1) {
    vec3 oc = ro - c;
    float b = dot(oc, rd);
    float cc = dot(oc, oc) - r * r;
    float disc = b * b - cc;
    if (disc < 0.0) return false;
    float sd = sqrt(disc);
    t0 = -b - sd;
    t1 = -b + sd;
    return t1 > 0.0;
}

struct HitInfo {
    float d;
    int mat;     /* 0=sky, 1=table, 2=pedestal, 3=glaze, 4=clay, 5=gold, 6=filament */
    int shardId;
    vec3 localP;
    float seamD;
    float veinW;
    float hot;
};

HitInfo mapScene(vec3 p, uint shardMask, uint filMask, bool doDetail) {
    HitInfo h;
    h.d = p.y + 0.36;
    h.mat = 1;
    h.shardId = -1;
    h.localP = p;
    h.seamD = 1.0;
    h.veinW = 0.018;
    h.hot = 0.0;

    float dPed = sdPedestal(p);
    if (dPed < h.d) {
        h.d = dPed;
        h.mat = 2;
        h.localP = p;
    }

    if (uFX.w < 0.5) {
        /* Intact bowl (Acts I & IV): single fast bowl evaluation */
        vec3 q = qrotInv(uShardQuat[0], p);
        float dBowl = sdBowlProfile(q);
        /* Subtle throwing rings in silhouette near surface */
        if (doDetail && abs(dBowl) < 0.04) {
            dBowl += 0.00075 * sin(q.y * 84.0 + 1.5 * fbm3(q * 3.5));
        }
        float veinProg = uShardSeed[0].w;
        float seamD = 1.0;
        float vW = 0.010;
        int id1 = 0, id2 = 1;
        if (abs(dBowl) < 0.045 && (veinProg > 0.001 || uFX.y > 0.001)) {
            seamD = seamDistIntact(q, id1, id2);
            vW = 0.0082 + 0.0042 * fbm3(q * 15.0);
            if (veinProg > 0.001) {
                float bead = smoothstep(vW, 0.0, seamD);
                dBowl -= 0.0028 * bead * veinProg;
            }
        }
        if (dBowl < h.d) {
            h.d = dBowl;
            h.localP = q;
            h.shardId = id1;
            h.seamD = seamD;
            h.veinW = vW;
            h.hot = uShardCom[id1].w;
            /* Determine glaze vs raw foot clay vs gold vein */
            float glazeLine = 0.068 + 0.012 * sin(atan(q.z, q.x) * 7.0 + 2.0 * sin(q.x * 9.0));
            bool isFootClay = (q.y < glazeLine);
            h.mat = isFootClay ? 4 : 3;
            if (veinProg > 0.001 && seamD < vW) {
                h.mat = 5;
            } else if ((uFX.y > 0.01 || uFX.x > 0.01) && seamD < 0.0042 && ((id1 == 11 && id2 == 22) || (id1 == 22 && id2 == 11))) {
                /* Single localized hairline crack glimmer right before shatter */
                h.mat = 5;
                h.hot = 0.45 * max(uFX.y, uFX.x);
            }
        }
    } else {
        /* Exploded / Reassembling 28 Voronoi Shards */
        for (int i = 0; i < 28; i++) {
            if ((shardMask & (1u << i)) == 0u) continue;
            vec4 sp = uShardPos[i];
            float dSph = length(p - sp.xyz) - sp.w;
            if (dSph > h.d + 0.01) continue;

            vec3 q = uShardCom[i].xyz + qrotInv(uShardQuat[i], p - sp.xyz);
            float dBowl = sdBowlProfile(q);
            int nbrHit = -1;
            float dCell = sdShardCell(i, q, nbrHit);
            float dShard = max(dBowl, dCell);

            if (doDetail && abs(dShard) < 0.025) {
                if (dCell > dBowl) {
                    /* Natural concoidal chipping along broken clay faces */
                    dShard += 0.0022 * (fbm3(q * 28.0) - 0.5);
                } else {
                    dShard += 0.00075 * sin(q.y * 84.0 + 1.5 * fbm3(q * 3.5));
                }
            }

            float veinProg = uShardSeed[i].w;
            float seamDist = max(-dCell, 0.0);
            float vW = 0.0082 + 0.0042 * fbm3(q * 15.0);
            if (veinProg > 0.001 && abs(dShard) < 0.03 && dBowl > dCell) {
                float bead = smoothstep(vW, 0.0, seamDist);
                dShard -= 0.0028 * bead * veinProg;
            }

            if (dShard < h.d) {
                h.d = dShard;
                h.shardId = i;
                h.localP = q;
                h.seamD = seamDist;
                h.veinW = vW;
                h.hot = uShardCom[i].w;
                float glazeLine = 0.068 + 0.012 * sin(atan(q.z, q.x) * 7.0 + 2.0 * sin(q.x * 9.0));
                if (dCell >= dBowl - 0.0015) {
                    /* Broken clay cross-section: subtle molten gold rim weld near outer/inner surfaces, keeping raw clay visible inside */
                    float rimWeld = smoothstep(-0.016, -0.002, dBowl) * veinProg;
                    h.mat = (rimWeld > 0.52) ? 5 : 4;
                    if (h.mat == 4) h.hot = 0.0;
                } else {
                    h.mat = (q.y < glazeLine) ? 4 : 3;
                    if (veinProg > 0.15 && seamDist < vW * veinProg) {
                        h.mat = 5;
                    } else {
                        h.hot = 0.0;
                    }
                }
            }
        }

        /* Molten gold filaments in Act III */
        if (filMask != 0u) {
            for (int k = 0; k < 24; k++) {
                if ((filMask & (1u << k)) == 0u) continue;
                float uF = 0.0;
                float df = sdFilament(p, k, uF);
                if (df < h.d) {
                    h.d = df;
                    h.mat = 6;
                    h.localP = p;
                    h.hot = (0.65 + 0.30 * sin(uF * 18.0 - uTime.x * 4.5)) * uFilA[k].w;
                }
            }
        }
    }

    return h;
}

vec3 calcNormal(vec3 p, uint shardMask, uint filMask) {
    const vec2 e = vec2(0.0012, -0.0012);
    return normalize(
        e.xyy * mapScene(p + e.xyy, shardMask, filMask, true).d +
        e.yyx * mapScene(p + e.yyx, shardMask, filMask, true).d +
        e.yxy * mapScene(p + e.yxy, shardMask, filMask, true).d +
        e.xxx * mapScene(p + e.xxx, shardMask, filMask, true).d
    );
}

float calcShadow(vec3 ro, vec3 rd, float maxT) {
    uint sMask = 0u;
    if (uFX.w > 0.5) {
        for (int i = 0; i < 28; i++) {
            float t0, t1;
            if (raySphere(ro, rd, uShardPos[i].xyz, uShardPos[i].w, t0, t1) && t0 < maxT) {
                sMask |= (1u << i);
            }
        }
    }
    float res = 1.0;
    float t = 0.025;
    for (int step = 0; step < 26; step++) {
        vec3 p = ro + rd * t;
        float d = mapScene(p, sMask, 0u, false).d;
        if (d < 0.0015) return 0.0;
        res = min(res, 12.0 * d / t);
        t += clamp(d, 0.015, 0.14);
        if (t > maxT) break;
    }
    return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 p, vec3 n, uint shardMask) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 4; i++) {
        float hr = 0.022 + 0.045 * float(i);
        float d = mapScene(p + n * hr, shardMask, 0u, false).d;
        occ += (hr - d) * sca;
        sca *= 0.65;
    }
    return clamp(1.0 - 2.6 * occ, 0.08, 1.0);
}

/* Studio Light-Tent Environment for authentic specular reflections on Kuro-Raku glaze & 24k Gold */
vec3 sampleStudioEnv(vec3 R, float rough, vec3 keyDir, vec3 rimDir) {
    /* Base dark warm charcoal studio tent */
    float upGrad = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 env = mix(vec3(0.012, 0.010, 0.010), vec3(0.038, 0.036, 0.042), upGrad);

    /* Key Softbox Panel (tall curved rectangle on right-front) */
    vec3 kU = normalize(cross(vec3(0.0, 1.0, 0.0), keyDir));
    vec3 kV = cross(keyDir, kU);
    float dK = dot(R, keyDir);
    if (dK > 0.0) {
        vec2 uvK = vec2(dot(R, kU), dot(R, kV)) / max(dK, 0.25);
        float boxDist = max(abs(uvK.x) - 0.32, abs(uvK.y) - 0.56);
        float softEdge = mix(0.11, 0.48, rough);
        float panel = smoothstep(softEdge, -0.06, boxDist);
        env += vec3(3.1, 2.75, 2.30) * panel * mix(1.0, 0.35, rough);
    }

    /* Overhead Diffused Strip Softbox (catches rim of bowl & upper gold veins!) */
    vec3 topDir = normalize(vec3(-0.15, 0.96, 0.22));
    float dTop = dot(R, topDir);
    if (dTop > 0.0) {
        vec2 uvT = R.xz / max(dTop, 0.25);
        float strip = smoothstep(mix(0.06, 0.5, rough), -0.02, max(abs(uvT.x) - 0.65, abs(uvT.y) - 0.20));
        env += vec3(1.9, 1.75, 1.55) * strip * mix(0.85, 0.25, rough);
    }

    /* Cool Slate Rim Strip Light (left-rear silhouette edge) */
    vec3 rU = normalize(cross(vec3(0.0, 1.0, 0.0), rimDir));
    vec3 rV = cross(rimDir, rU);
    float dR = dot(R, rimDir);
    if (dR > 0.0) {
        vec2 uvR = vec2(dot(R, rU), dot(R, rV)) / max(dR, 0.25);
        float rimStrip = smoothstep(mix(0.05, 0.42, rough), -0.02, max(abs(uvR.x) - 0.16, abs(uvR.y) - 0.72));
        env += vec3(0.95, 1.25, 1.85) * rimStrip * mix(1.0, 0.35, rough);
    }

    /* Warm Amber Wraparound Fill Scrims (critical so metallic 24k gold gleams warmly on all curves!) */
    vec3 bounceDir = normalize(vec3(-keyDir.x * 0.75, 0.18, -keyDir.z * 0.75));
    float b = pow(max(dot(R, bounceDir), 0.0), mix(2.2, 1.2, rough));
    env += vec3(0.42, 0.30, 0.14) * b;

    vec3 lowBounce = normalize(vec3(keyDir.x * 0.4, -0.35, keyDir.z * 0.4));
    float lb = pow(max(dot(R, lowBounce), 0.0), 1.8);
    env += vec3(0.28, 0.20, 0.10) * lb;

    /* Broad warm studio soft fill across horizontal band */
    float horizonWarm = exp(-3.5 * R.y * R.y);
    env += vec3(0.18, 0.14, 0.09) * horizonWarm;

    /* Molten gold ambient bounce during Act III */
    if (uTime.w > 0.01) {
        float gBounce = pow(max(dot(R, normalize(vec3(0.0, 0.2, 0.0) - R)), 0.0), 2.0);
        env += vec3(0.55, 0.22, 0.03) * uTime.w * (0.20 + 0.40 * gBounce);
    }

    return env;
}

vec3 fresnelSchlick(float cosTheta, vec3 F0) {
    return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

float ggxDist(float NoH, float rough) {
    float a = rough * rough;
    float a2 = a * a;
    float d = NoH * NoH * (a2 - 1.0) + 1.0;
    return a2 / (PI * d * d + 1e-6);
}

float geomSmith(float NoV, float NoL, float rough) {
    float r = rough + 1.0;
    float k = (r * r) * 0.125;
    float g1 = NoV / (NoV * (1.0 - k) + k);
    float g2 = NoL / (NoL * (1.0 - k) + k);
    return g1 * g2;
}

vec3 shadePBR(vec3 p, vec3 V, vec3 N, vec3 albedo, float metallic, float rough,
              float clearcoat, vec3 emissive, vec3 keyDir, vec3 rimDir, float sh, float ao) {
    float NoV = max(dot(N, V), 0.001);
    vec3 R = reflect(-V, N);

    vec3 F0 = mix(vec3(0.04), albedo, metallic);
    vec3 Lo = vec3(0.0);

    /* Direct Key Light */
    {
        vec3 L = keyDir;
        vec3 H = normalize(V + L);
        float NoL = max(dot(N, L), 0.0);
        float NoH = max(dot(N, H), 0.0);
        float HoV = max(dot(H, V), 0.0);
        vec3 F = fresnelSchlick(HoV, F0);
        float D = ggxDist(NoH, rough);
        float G = geomSmith(NoV, NoL, rough);
        vec3 spec = (D * G * F) / (4.0 * NoV * NoL + 1e-4);
        vec3 kD = (1.0 - F) * (1.0 - metallic);
        vec3 lightCol = vec3(2.9, 2.55, 2.15);
        Lo += (kD * albedo / PI + spec) * lightCol * NoL * sh;

        if (clearcoat > 0.01) {
            float Dc = ggxDist(NoH, 0.10);
            float Fc = fresnelSchlick(HoV, vec3(0.045)).x;
            float Gc = geomSmith(NoV, NoL, 0.10);
            Lo += vec3(Dc * Gc * Fc / (4.0 * NoV * NoL + 1e-4)) * lightCol * NoL * sh * clearcoat;
        }
    }

    /* Direct Cool Rim Light */
    {
        vec3 L = rimDir;
        vec3 H = normalize(V + L);
        float NoL = max(dot(N, L), 0.0);
        float NoH = max(dot(N, H), 0.0);
        float HoV = max(dot(H, V), 0.0);
        vec3 F = fresnelSchlick(HoV, F0);
        float D = ggxDist(NoH, rough);
        float G = geomSmith(NoV, NoL, rough);
        vec3 spec = (D * G * F) / (4.0 * NoV * NoL + 1e-4);
        vec3 kD = (1.0 - F) * (1.0 - metallic);
        vec3 rimCol = vec3(0.85, 1.15, 1.75);
        Lo += (kD * albedo / PI + spec) * rimCol * NoL * (0.4 + 0.6 * ao);

        if (clearcoat > 0.01) {
            float Dc = ggxDist(NoH, 0.12);
            float Fc = fresnelSchlick(HoV, vec3(0.045)).x;
            Lo += vec3(Dc * Fc * 0.25) * rimCol * NoL * clearcoat;
        }
    }

    /* Dynamic Molten Gold Center Light (Act III) */
    if (uTime.w > 0.01) {
        vec3 gPos = vec3(0.0, 0.45, 0.0);
        vec3 toG = gPos - p;
        float distG = length(toG) + 0.25;
        vec3 Lg = toG / max(length(toG), 1e-4);
        float NoLg = max(dot(N, Lg), 0.0);
        float atten = uTime.w / (distG * distG);
        vec3 gCol = vec3(3.2, 1.35, 0.22) * atten;
        vec3 kD = (1.0 - metallic) * albedo / PI;
        vec3 Hg = normalize(V + Lg);
        vec3 Fg = fresnelSchlick(max(dot(Hg, V), 0.0), F0);
        float Dg = ggxDist(max(dot(N, Hg), 0.0), max(rough, 0.18));
        Lo += (kD + Dg * Fg * 0.25) * gCol * NoLg;
    }

    /* Studio IBL Reflection & Diffuse Ambient */
    vec3 F_ibl = fresnelSchlick(NoV, F0);
    vec3 kD_ibl = (1.0 - F_ibl) * (1.0 - metallic);
    vec3 envSpec = sampleStudioEnv(R, rough, keyDir, rimDir);
    vec3 envDiff = vec3(0.045, 0.042, 0.046) * (0.65 + 0.35 * N.y);
    vec3 ambient = (kD_ibl * albedo * envDiff + envSpec * F_ibl) * ao;

    if (clearcoat > 0.01) {
        float Fc = fresnelSchlick(NoV, vec3(0.045)).x;
        ambient += sampleStudioEnv(R, 0.09, keyDir, rimDir) * Fc * clearcoat * ao;
    }

    return Lo + ambient + emissive;
}

void main() {
    vec2 ndc = vUV * 2.0 - 1.0;
    vec3 ro = uCamPos.xyz;
    vec3 rd = normalize(uCamFwd.xyz + ndc.x * uCamPos.w * uCamFwd.w * uCamRight.xyz + ndc.y * uCamPos.w * uCamUp.xyz);

    float camAng = atan(ro.z, ro.x);
    float keyAng = camAng - 0.92 + 0.14 * sin(uTime.x * 0.18);
    float rimAng = camAng + 2.35;
    vec3 keyDir = normalize(vec3(cos(keyAng) * 0.78, 0.68, sin(keyAng) * 0.78));
    vec3 rimDir = normalize(vec3(cos(rimAng) * 0.85, 0.42, sin(rimAng) * 0.85));

    /* Per-pixel ray-sphere acceleration mask */
    uint shardMask = 0u;
    uint filMask = 0u;
    float tMin = 100.0, tMax = 0.0;

    /* Check pedestal/bowl global bound */
    float ts0, ts1;
    if (raySphere(ro, rd, vec3(0.0, 0.45, 0.0), 2.45, ts0, ts1)) {
        tMin = min(tMin, max(ts0, 0.05));
        tMax = max(tMax, ts1);
    }
    if (uFX.w > 0.5) {
        for (int i = 0; i < 28; i++) {
            float a, b;
            if (raySphere(ro, rd, uShardPos[i].xyz, uShardPos[i].w, a, b)) {
                shardMask |= (1u << i);
                tMin = min(tMin, max(a, 0.05));
                tMax = max(tMax, b);
            }
        }
        if (uTime.w > 0.001) {
            for (int k = 0; k < 24; k++) {
                if (uFilA[k].w < 0.01) continue;
                vec3 mid = 0.5 * (uFilA[k].xyz + uFilB[k].xyz) - vec3(0.0, uFilB[k].w * 0.5, 0.0);
                float rad = 0.5 * length(uFilB[k].xyz - uFilA[k].xyz) + uFilB[k].w + 0.06;
                float a, b;
                if (raySphere(ro, rd, mid, rad, a, b)) {
                    filMask |= (1u << k);
                    tMin = min(tMin, max(a, 0.05));
                    tMax = max(tMax, b);
                }
            }
        }
    }
    /* Floor plane intersection t */
    if (rd.y < -0.001) {
        float tFloor = (-0.36 - ro.y) / rd.y;
        if (tFloor > 0.0 && tFloor < 16.0) {
            tMax = max(tMax, tFloor + 0.05);
            if (tMin > 90.0) tMin = tFloor - 0.05;
        }
    }

    float t = max(tMin, 0.05);
    float maxDist = min(max(tMax, 6.0), 16.0);
    HitInfo hit;
    hit.mat = 0;
    hit.d = 1e5;

    if (t < maxDist) {
        for (int step = 0; step < 96; step++) {
            vec3 p = ro + rd * t;
            HitInfo h = mapScene(p, shardMask, filMask, false);
            if (h.d < 0.0008 * (1.0 + 0.35 * t)) {
                hit = h;
                break;
            }
            t += h.d * 0.88;
            if (t > maxDist) break;
        }
    }

    /* Dark warm-charcoal studio cyclorama backdrop */
    float bgSpot = pow(max(dot(rd, normalize(-ro + vec3(0.0, 0.55, 0.0))), 0.0), 3.0);
    float bgGrad = clamp(rd.y * 0.6 + 0.4, 0.0, 1.0);
    vec3 bgCol = mix(vec3(0.012, 0.011, 0.012), vec3(0.036, 0.032, 0.030), bgSpot)
               + vec3(0.012, 0.013, 0.016) * (1.0 - bgGrad);
    vec3 col = bgCol;

    float outDist = 16.0;

    if (hit.mat > 0) {
        vec3 p = ro + rd * t;
        hit = mapScene(p, shardMask, filMask, true);
        vec3 N = calcNormal(p, shardMask, filMask);
        vec3 V = -rd;
        outDist = t;

        float sh = calcShadow(p + N * 0.004, keyDir, 3.5);
        float ao = calcAO(p, N, shardMask);

        if (hit.mat == 1) {
            /* Honed dark basalt studio tabletop melting exponentially into exact cyclorama bgCol */
            float grain = fbm3(vec3(p.xz * 5.0, 1.2));
            vec3 alb = mix(vec3(0.005, 0.005, 0.006), vec3(0.011, 0.011, 0.012), grain);
            float rough = mix(0.42, 0.62, grain);
            float distFade = exp(-0.42 * max(length(p.xz) - 1.05, 0.0));
            float pedAO = smoothstep(0.95, 1.38, length(p.xz));
            col = shadePBR(p, V, N, alb, 0.0, rough, 0.0, vec3(0.0), keyDir, rimDir, sh, ao * mix(0.25, 1.0, pedAO));
            col = mix(bgCol, col, distFade);
        } else if (hit.mat == 2) {
            /* Shou Sugi Ban charred cedar pedestal (deep carbonized ebony grain + organic checking) */
            float woodWarp = fbm3(vec3(p.x * 2.8, p.y * 2.0, p.z * 0.9));
            float grainLine = 0.5 + 0.32 * sin(p.x * 24.0 + 6.5 * woodWarp) + 0.18 * sin(p.x * 58.0 + 9.0 * woodWarp);
            float charFissure = smoothstep(0.28, 0.72, fbm3(vec3(p.x * 42.0, p.y * 7.0, p.z * 4.0)));
            float ridge = smoothstep(0.22, 0.85, grainLine * 0.60 + charFissure * 0.45);
            vec3 alb = mix(vec3(0.006, 0.005, 0.005), vec3(0.028, 0.020, 0.013), ridge);
            float gx = sin((p.x + 0.004) * 24.0 + 6.5 * woodWarp) - sin(p.x * 24.0 + 6.5 * woodWarp);
            vec3 Np = normalize(N + 0.14 * vec3(gx, 0.0, (charFissure - 0.5) * 0.35));
            float rough = mix(0.70, 0.38, ridge);
            float bowlAO = (p.y > -0.02) ? smoothstep(0.24, 0.58, length(p.xz)) : 1.0;
            if (uFX.w > 0.5) bowlAO = mix(bowlAO, 1.0, clamp(uTime.z * 0.8, 0.0, 0.85));
            col = shadePBR(p, V, Np, alb, 0.0, rough, 0.06, vec3(0.0), keyDir, rimDir, sh, ao * mix(0.28, 1.0, bowlAO));
        } else if (hit.mat == 3) {
            /* Kuro-Raku Black Ceramic Glaze with organic yuzuhada dimples & warm kiln blush */
            vec3 q = hit.localP;
            float dimple = fbm3(q * 22.0);
            float pit = cellPits(q * 26.0);
            float pin = smoothstep(0.14, 0.36, pit);
            float mottle = fbm3(q * 6.5);
            float rimThin = smoothstep(0.72, 0.86, q.y);
            float footThin = 1.0 - smoothstep(0.06, 0.14, q.y);

            vec3 glazeBase = mix(vec3(0.010, 0.009, 0.010), vec3(0.034, 0.019, 0.013), mottle * 0.70);
            glazeBase = mix(glazeBase, vec3(0.072, 0.036, 0.018), clamp(rimThin * 0.55 + footThin * 0.65, 0.0, 0.85));

            float nEps = 0.008;
            float dX = fbm3((q + vec3(nEps,0,0)) * 22.0) - dimple;
            float dY = fbm3((q + vec3(0,nEps,0)) * 22.0) - dimple;
            float dZ = fbm3((q + vec3(0,0,nEps)) * 22.0) - dimple;
            vec3 dimpGrad = vec3(dX, dY, dZ) / nEps;
            vec3 Nglaze = normalize(N + 0.0042 * qrot(uShardQuat[max(hit.shardId, 0)], dimpGrad));

            float rough = mix(0.28, 0.10, pin) + 0.08 * mottle;
            col = shadePBR(p, V, Nglaze, glazeBase, 0.0, rough, 0.90, vec3(0.0), keyDir, rimDir, sh, ao);
        } else if (hit.mat == 4) {
            /* Pale Raw Stoneware Clay with smooth organic mineral chamotte flecks (zero square grid!) */
            vec3 q = hit.localP;
            float grog = fbm3(q * 38.0);
            float speck = smoothstep(0.66, 0.78, noise3(q * 115.0));
            vec3 clayAlb = mix(vec3(0.64, 0.56, 0.45), vec3(0.83, 0.76, 0.64), grog);
            clayAlb = mix(clayAlb, vec3(0.24, 0.19, 0.15), speck * 0.55);

            vec3 clayGrad = vec3(fbm3(q * 48.0 + 0.1) - grog, fbm3(q * 48.0 + vec3(0,0.1,0)) - grog, 0.0);
            vec3 Nclay = normalize(N + 0.25 * clayGrad);
            col = shadePBR(p, V, Nclay, clayAlb, 0.0, 0.86, 0.0, vec3(0.0), keyDir, rimDir, sh, ao);
        } else {
            /* 24k Metallic Gold Kintsugi Vein (mat 5) or Molten Filament (mat 6) */
            vec3 q = hit.localP;
            float brush = fbm3(q * 55.0);
            vec3 goldAlb = mix(vec3(1.00, 0.78, 0.32), vec3(1.00, 0.87, 0.48), brush);
            float rough = (hit.mat == 6) ? 0.13 : mix(0.14, 0.24, brush);
            vec3 N_gold = normalize(N + 0.04 * vec3(brush - 0.5, 0.0, (1.0 - brush) - 0.5));

            float hot = clamp(hit.hot, 0.0, 1.0);
            vec3 meltEmissive = mix(vec3(1.15, 0.36, 0.04), vec3(2.10, 0.95, 0.16), hot) * hot;
            if (hit.mat == 6) {
                meltEmissive *= 1.15;
            }
            col = shadePBR(p, V, N_gold, goldAlb, 0.94, rough, 0.18, meltEmissive, keyDir, rimDir, sh, ao);
        }
    }

    /* Volumetric studio key-light beam haze in Act II & III */
    if (uFX.z > 0.01) {
        float beam = pow(max(dot(rd, -keyDir), 0.0), 4.0) * 0.06 + pow(max(dot(rd, -rimDir), 0.0), 6.0) * 0.04;
        float depthFrac = clamp(outDist / 7.0, 0.0, 1.0);
        col += (vec3(0.32, 0.28, 0.23) * beam + vec3(0.04, 0.035, 0.03) * 0.15) * depthFrac * uFX.z;
    }

    oColor = vec4(max(col, 0.0), 1.0);
    oDist = outDist;
}
