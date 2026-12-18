#version 450 core
in vec2 v_uv;
layout(location = 0) out vec4 fragCloud;
layout(location = 1) out vec4 fragDepth;

uniform vec2 u_res;
uniform float u_time;
uniform sampler3D u_baseNoise;
uniform sampler3D u_detailNoise;

const float PI = 3.14159265359;
const float R_E = 520.0;
const vec3 EARTH_C = vec3(0.0, -520.0, 0.0);

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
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

float dualHG(float cosT) {
    return mix(hg(cosT, 0.76), hg(cosT, -0.25), 0.22);
}

/* ---------------- Lightning Strikes (for internal cloud scatter) ---------------- */
float strikeEnvelope(float t, float t0, float dur) {
    float dt = t - t0;
    if (dt < 0.0 || dt > dur) return 0.0;
    // Leader, return stroke and a softer delayed re-illumination.
    float delay = 0.15 + 0.13 * fract(t0 * 1.73);
    float front = smoothstep(0.0, 0.045, dt) * exp(-13.0 * max(dt - 0.05, 0.0));
    float echo = smoothstep(delay, delay + 0.026, dt) * exp(-8.0 * max(dt - delay - 0.03, 0.0));
    return front + echo * (dur - 1.0) * 0.72 + 0.12 * smoothstep(0.0, 0.15, dt) * exp(-3.8 * dt / dur);
}

struct Strike {
    vec3 a;
    vec3 b;
    float env;
    vec3 col;
};

void getStrikes(float t, out Strike s[4]) {
    float e0 = strikeEnvelope(t, 12.6, 1.4) + strikeEnvelope(t, 28.8, 1.6);
    vec3 a0 = (t < 20.0) ? vec3(1.2, 8.8, 1.5) : vec3(-1.8, 9.2, 1.2);
    vec3 b0 = (t < 20.0) ? vec3(0.4, 3.2, 0.8) : vec3(0.4, 4.2, -0.2);
    s[0] = Strike(a0, b0, e0 * 0.85, vec3(0.45, 0.42, 1.55));

    float e1 = strikeEnvelope(t, 37.6, 1.7) + strikeEnvelope(t, 56.8, 1.9) * 0.85;
    vec3 a1 = (t < 53.0) ? vec3(-1.3, 11.6, 2.2) : vec3(0.2, 11.4, 0.6);
    vec3 b1 = (t < 53.0) ? vec3(0.2, 7.6, 2.7) : vec3(-0.6, 7.8, -0.4);
    s[1] = Strike(a1, b1, e1 * 1.10, vec3(0.40, 0.68, 1.60));

    float e2 = strikeEnvelope(t, 41.8, 1.5) + strikeEnvelope(t, 44.0, 2.2) * 1.20;
    s[2] = Strike(vec3(0.7, 11.8, 2.2), vec3(1.3, 7.8, 1.9), e2 * 1.15, vec3(0.55, 0.38, 1.65));

    float e3 = strikeEnvelope(t, 44.1, 2.0) * 0.85 + strikeEnvelope(t, 48.9, 1.8) * 1.15;
    s[3] = Strike(vec3(-1.4, 11.7, 2.4), vec3(-2.1, 8.0, 2.7), e3 * 0.95, vec3(0.32, 0.78, 1.65));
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

/* ---------------- Supercell Macro Envelope & Density ---------------- */
float macroCloud(vec3 p, float time, vec3 camPos, float seaFade, float act3Seal, out float hOut, out float interiorMask, out float isSea) {
    vec3 rel = p - EARTH_C;
    float rLen = length(rel);
    float h = rLen - R_E;
    hOut = h;
    interiorMask = 0.0;
    isSea = 0.0;
    if (h < 0.75 || h > 14.8) return 0.0;

    vec2 xz = rel.xz * (R_E / max(rLen, 1.0));
    float dist2 = dot(xz, xz);
    float distCenter = sqrt(dist2);

    float storm = 0.0;
    if (distCenter < 20.0) {
        vec2 q = xz - vec2(-0.24, 0.18) * max(h - 3.0, 0.0);
        float r = length(q);

        if (h < 3.8 && r < 15.5) {
            float wallShelf = smoothstep(13.5, 3.2, r) * smoothstep(0.78, 1.32, h) * (1.0 - smoothstep(2.5, 3.8, h));
            float wallCollar = exp(-pow((r - 3.8) / 3.8, 2.0)) * smoothstep(0.88, 1.40, h) * (1.0 - smoothstep(2.6, 3.8, h));
            storm = max(wallShelf * 0.96, wallCollar * 0.98);
        }

        if (h > 1.35 && h < 13.8 && r < 15.0) {
            float ang = 1.55 * exp(-r * 0.10) + 0.09 * h + time * 0.032;
            float cs = cos(ang), sn = sin(ang);
            vec2 qr = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
            float theta = atan(qr.y, qr.x);
            float spiralFlute = 0.5 + 0.5 * cos(theta * 3.0 + h * 0.58 - r * 0.24);
            float upRad = mix(7.6, 12.2, smoothstep(2.0, 10.5, h)) + 1.4 * spiralFlute;
            float updraft = smoothstep(upRad + 1.4, upRad - 3.8, r)
                          * smoothstep(1.35, 2.3, h)
                          * (1.0 - smoothstep(12.2, 13.8, h));
            storm = max(storm, updraft);
        }

        if (h > 1.4 && h < 9.2 && distCenter < 10.0) {
            vec2 f1 = xz - vec2(-5.2, -3.5);
            float d1 = dot(f1, f1);
            if (d1 < 12.96) {
                float feeder1 = smoothstep(3.6, 0.9, sqrt(d1)) * smoothstep(1.4, 2.5, h) * (1.0 - smoothstep(7.6, 9.2, h));
                storm = max(storm, feeder1);
            }
        }

        if (h > 2.2 && h < 10.0 && distCenter < 12.5) {
            vec2 f2 = xz - vec2(-8.6, 1.8);
            float d2 = dot(f2, f2);
            if (d2 < 11.56) {
                float feeder2 = smoothstep(3.4, 0.8, sqrt(d2)) * smoothstep(2.2, 3.5, h) * (1.0 - smoothstep(8.4, 10.0, h));
                storm = max(storm, feeder2);
            }
        }

        if (h > 10.8 && h < 14.7 && r < 7.4) {
            float overDome = smoothstep(7.4, 1.5, r)
                           * smoothstep(10.8, 12.2, h)
                           * (1.0 - smoothstep(13.3, 14.7, h));
            storm = max(storm, overDome);
        }
    }

    if (h > 7.4 && h < 14.2 && distCenter < 34.0) {
        vec2 anvC = xz - vec2(-1.6, 2.0);
        float anvDist2 = dot(anvC, anvC);
        if (anvDist2 < 950.0) {
            float anvDist = sqrt(anvDist2);
            float anvLobes = 0.5 + 0.5 * cos(atan(anvC.y, anvC.x) * 5.0 + 0.7);
            float anvRad = 26.0 + 4.8 * anvLobes;
            float anvil = smoothstep(anvRad, 7.5, anvDist)
                        * smoothstep(7.4, 8.8, h)
                        * (1.0 - smoothstep(12.5, 14.2, h));
            storm = max(storm, anvil);
        }
    }

    float cloudSea = 0.0;
    if (seaFade > 0.001 && h > 2.6 && h < 8.4 && distCenter > 5.0 && distCenter < 238.0) {
        float seaRad = smoothstep(5.0, 14.0, distCenter) * (1.0 - smoothstep(182.0, 238.0, distCenter));
        float seaBand = 0.88 + 0.12 * sin(xz.x * 0.055 + xz.y * 0.042 + fbm2(xz * 0.03) * 3.5);
        float seaH = smoothstep(2.6, 3.8, h) * (1.0 - smoothstep(5.8, 8.4, h));
        cloudSea = seaRad * seaH * seaBand * seaFade;
    }

    float coreFloor = 0.0;
    if (act3Seal > 0.001 && h > 1.0 && h < 8.9 && distCenter < 24.0) {
        coreFloor = act3Seal * smoothstep(24.0, 8.0, distCenter) * smoothstep(1.0, 2.2, h) * (1.0 - smoothstep(7.8, 8.9, h));
    }

    float m = max(max(storm, cloudSea), coreFloor * 0.90);
    if (m <= 0.0015) return 0.0;

    if (h > 6.8 && h < 13.5 && distCenter < 13.0) {
        vec3 cavCenter = vec3(0.0, 10.5, 1.4);
        vec3 dcav = p - cavCenter;
        vec3 cavRel = dcav * vec3(1.0 / 3.0, 1.0 / 1.45, 1.0 / 3.2);
        float cavDist = length(cavRel);
        float cavern = smoothstep(1.12, 0.76, cavDist);

        vec3 entryA = vec3(-5.0, 9.2, -4.2);
        vec3 abE = cavCenter - entryA;
        float uE = clamp(dot(p - entryA, abE) / dot(abE, abE), 0.0, 1.0);
        float entryDist = length(p - mix(entryA, cavCenter, uE));
        float entryRift = smoothstep(2.4, 1.1, entryDist) * smoothstep(7.5, 1.5, length(dcav));
        cavern = max(cavern, entryRift * 0.92);
        m = clamp(m - cavern, 0.0, 1.0);
    }

    vec3 dcam = p - camPos;
    float dcam2 = dot(dcam, dcam);
    if (dcam2 < 0.2025) {
        m *= smoothstep(0.18, 0.45, sqrt(dcam2));
    }

    isSea = clamp((cloudSea - storm) * 2.0, 0.0, 1.0);
    if (distCenter < 16.0 && h > 5.0 && h < 13.6) {
        interiorMask = smoothstep(16.0, 6.0, distCenter) * smoothstep(5.0, 7.6, h) * (1.0 - smoothstep(12.2, 13.6, h));
    }
    if (coreFloor > 0.01) isSea = -coreFloor;
    return m;
}

float sampleCloudDensity(vec3 p, float time, float macro, float h, float isSea, float distCam, bool highDetail) {
    if (macro <= 0.001) return 0.0;
    float coreFloor = max(-isSea, 0.0);
    float seaFlag = max(isSea, 0.0);
    vec3 wind = vec3(-time * 0.015, -time * 0.008, -time * 0.010);

    vec4 b1 = texture(u_baseNoise, p * 0.115 + wind);
    float mixR = b1.r;
    float r2 = dot(p.xz, p.xz);
    if (r2 > 324.0 && distCam >= 0.0) {
        vec4 b2 = texture(u_baseNoise, p * 0.035 - wind * 0.5 + vec3(0.27, 0.61, 0.13));
        mixR = mix(b1.r, b2.r, smoothstep(18.0, 55.0, sqrt(r2)));
    }
    float wfbm = b1.g * 0.625 + b1.b * 0.25 + b1.a * 0.125;

    float baseShape = clamp((mixR - (1.0 - wfbm) * 0.28) / 0.76, 0.0, 1.0);
    baseShape = mix(baseShape, 0.50 + 0.50 * baseShape, seaFlag * 0.85);
    baseShape = max(baseShape, 0.65 * coreFloor);
    float fillFactor = mix(0.89, 1.15, seaFlag);
    float cloud = clamp((baseShape - (1.0 - macro) * fillFactor) / max(macro * fillFactor, 0.08), 0.0, 1.0);
    if (cloud <= 0.001) return 0.0;

    float scale = mix(3.0, 4.0, smoothstep(2.0, 9.0, h)) * mix(1.0, 0.90, smoothstep(12.0, 14.2, h));
    scale *= smoothstep(0.0, 0.16, macro);
    if (cloud > 0.66) return scale;

    if (highDetail) {
        vec4 d = texture(u_detailNoise, p * 0.46 + wind * 2.0);
        float dFbm = d.r * 0.625 + d.g * 0.25 + d.b * 0.125;
        if (distCam >= 0.0 && distCam < 20.0) {
            vec4 dHi = texture(u_detailNoise, p * 0.96 + wind * 2.4);
            dFbm = mix(dFbm, dHi.r * 0.6 + dHi.g * 0.4, (1.0 - smoothstep(4.0, 20.0, distCam)) * 0.55);
        }
        float hFrac = clamp((h - 1.2) / 11.8, 0.0, 1.0);
        float erode = mix(dFbm, 1.0 - dFbm, clamp(hFrac * 1.4, 0.0, 1.0));
        float erodeAmt = mix(0.32, 0.10, seaFlag) * (1.0 - coreFloor * 0.65);
        cloud = clamp((cloud - (1.0 - erode) * erodeAmt) / max(1.0 - erodeAmt, 0.1), 0.0, 1.0);
    }
    return smoothstep(0.02, 0.46, cloud) * scale;
}


void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / u_res.y;
    float t = u_time;

    vec3 camPos, camTarget;
    float camRoll, fovDeg;
    getCamera(t, camPos, camTarget, camRoll, fovDeg);
    if(t<16.){
        float u=smoothstep(5.,16.,t);
        vec3 p=vec3(2.6-.09*t,.088+.009*sin(1.8*t),-18.+.26*t);
        p.y-=dot(p.xz,p.xz)/1040.;
        float yaw=1.18-.022*t;
        vec3 v=normalize(mix(vec3(sin(yaw),-.16+.018*sin(t*.8),cos(yaw)),normalize(camTarget-camPos),u));
        camPos=mix(p,camPos,u);
        camTarget=camPos+v;
        camRoll=mix(.019*sin(.82*t),camRoll,u);
        fovDeg=mix(53.,fovDeg,u);
    }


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

    Strike strikes[4];
    getStrikes(t, strikes);
    float seaFade = smoothstep(28.0, 41.0, t);
    float act3Seal = smoothstep(32.0, 39.0, t) * (1.0 - smoothstep(52.0, 57.0, t));

    bool anyStrike = false;
    for (int k = 0; k < 4; k++) {
        if (strikes[k].env > 0.01) anyStrike = true;
    }

    vec2 hitE = raySphere(camPos, rd, EARTH_C, R_E);
    bool hitsOcean = (hitE.x > 0.0);
    float maxDist = hitsOcean ? hitE.x : 265.0;

    float camH = length(camPos - EARTH_C) - R_E;

    vec2 shellOuter = raySphere(camPos, rd, EARTH_C, R_E + 14.8);
    vec2 shellInner = raySphere(camPos, rd, EARTH_C, R_E + 0.72);

    float tStart = max(shellOuter.x, 0.0);
    float tEnd = min(shellOuter.y, maxDist);
    if (camH < 0.72 && shellInner.y > 0.0 && rd.y > 0.0) {
        tStart = max(tStart, shellInner.y);
    }

    vec3 cloudLight = vec3(0.0);
    // Very bright sources remain visible through small transmittances.
    float cutoff = mix(.015,.00008,smoothstep(.9994,.99987,dot(rd,sunDir)));
    float transmittance = 1.0;
    float cloudDistSum = 0.0;
    float nearDistSum = 0.0;
    float nearOpSum = 0.0;

    if (tEnd > 0.) {
        float jitter = 0.5 + 0.08 * (hash12(gl_FragCoord.xy) - 0.5);
        float tCur = tStart;
        // Finer strata under the deck, where shallow rays skim thin cloud edges.
        float stride = mix(0.82, 1.0, smoothstep(1.5, 4.5, camH));

        // Merge a second, coarser set of rain samples into the cloud march.
        // Clip to the storm and ocean, including air below the cloud shell.
        vec2 bounds = raySphere(camPos,rd,vec3(0.,1.,.2),15.);
        float lo = max(bounds.x,0.);
        float dr = max(0.,min(bounds.y,tEnd)-lo)/64.;
        int r = 0;
        bool prevEmpty = false;
        float lastSkip = .20;
        for (int i = 0; i < 324; i++) {
            if (transmittance < cutoff) break;
            float rt = lo+(float(r)+.5)*dr;
            if(dr>0. && r<64 && rt<=tCur){
                r++;
                vec3 rp = camPos+rd*rt;
                float rh = length(rp-EARTH_C)-R_E;
                float rad = length(rp.xz-vec2(0.,.2));
                if(rh>=2.5 || rad>=14.5) continue;
                float veil = (1.-smoothstep(1.1,2.5,rh))*(1.-smoothstep(8.,14.5,rad));
                float rain = fbm2(vec2((rp.x+rh*.24)*2.8,rp.z*.7-t*.25));
                float extinction = veil*(.017+.26*(1.-smoothstep(4.,12.,rad))*smoothstep(.34,.69,rain));
                float op = transmittance*(1.-exp(-extinction*dr));
                // Direct light through breaks in the deck. Keep the sky fill in shadow.
                float od = 0.;
                for(int j=0;j<12;j++){
                    vec3 q = rp+sunDir*(float(j)+.5)*1.15;
                    float height,mask,sea;
                    float cover = macroCloud(q,t,camPos,seaFade,act3Seal,height,mask,sea);
                    od += sampleCloudDensity(q,t,cover,height,sea,rt,false)*1.127;
                    if(od>7.) break;
                }
                float phase = hg(dot(rd,sunDir),.68);
                vec3 lit = vec3(.018,.028,.048)+vec3(.72,.35,.17)*phase*exp(-od);
                cloudLight += lit*op;
                cloudDistSum += rt*op;
                nearDistSum += rt*op*transmittance*transmittance;
                nearOpSum += op*transmittance*transmittance;
                transmittance -= op;
                continue;
            }
            if (tCur >= tEnd) break;

            float dtBase = min(0.36, 0.045 + tCur * 0.0028) * stride;
            float dt = dtBase * mix(1.75, 1.0, smoothstep(0.04, 0.32, transmittance));
            float tSample = tCur + jitter * dt;
            tSample = clamp(tSample, tStart, tEnd);
            vec3 p = camPos + rd * tSample;

            float h, interiorMask, isSea;
            float macro = macroCloud(p, t, camPos, seaFade, act3Seal, h, interiorMask, isSea);

            if (macro <= 0.0015) {
                lastSkip = max(dtBase * 1.8, tCur * 0.012);
                tCur += lastSkip;
                prevEmpty = true;
                continue;
            }
            if (prevEmpty) {
                tCur = max(tCur - lastSkip * 0.85, tStart);
                dtBase = min(0.36, 0.045 + tCur * 0.0028) * stride;
                dt = dtBase * mix(1.75, 1.0, smoothstep(0.04, 0.32, transmittance));
                tSample = clamp(tCur + jitter * dt, tStart, tEnd);
                p = camPos + rd * tSample;
                macro = macroCloud(p, t, camPos, seaFade, act3Seal, h, interiorMask, isSea);
                prevEmpty = false;
            }

            float macroSoft = macro * smoothstep(0.0015, 0.032, macro);
            float distArg = (transmittance > 0.22) ? tSample : 99.0;
            float dens = sampleCloudDensity(p, t, macroSoft, h, isSea, distArg, tSample < 60.0);
            if (dens > 0.003) {
                float sunOD = mix(interiorMask * 6.5, 24.0, smoothstep(0.75, 0.88, interiorMask));
                if (interiorMask <= 0.85) {
                    float lSteps[6] = float[](.08,.25,.61,1.35,2.65,4.9);
                    for (int l = 0; l < 6; l++) {
                        if (sunOD > 15.0) break;
                        vec3 lp = p + sunDir * lSteps[l];
                        float lh, li, ls;
                        float lm = macroCloud(lp, t, camPos, seaFade, act3Seal, lh, li, ls);
                        if (lm > 0.005) {
                            float ld = sampleCloudDensity(lp, t, lm, lh, ls, tSample, false);
                            float lWeight = (l == 0) ? .16 : 1.36*(lSteps[l] - lSteps[l - 1]);
                            sunOD += ld * lWeight;
                        }
                    }
                }

                float cosT = dot(rd, sunDir);
                // Narrow forward lobe on sunlit, optically thin edges.
                float phase = mix(dualHG(cosT),hg(cosT,.925),.12*exp(-sunOD));
                float powder = 1.0 - 0.72 * exp(-dens * 2.2);
                vec3 sunAtt = vec3(0.0);
                float amp = 1.0, ext = 1.0, phMix = 1.0;
                for (int o = 0; o < 3; o++) {
                    sunAtt += amp * exp(-sunOD * 0.90 * ext) * mix(0.15, phase, phMix);
                    amp *= 0.40;
                    ext *= 0.42;
                    phMix *= 0.60;
                }
                float hNorm = clamp((h - 1.0) / 12.5, 0.0, 1.0);
                vec3 sunHorizonCol = mix(vec3(1.85, 0.78, 0.42), vec3(1.65, 1.48, 1.30), smoothstep(0.16, 0.72, hNorm));
                vec3 localSunCol = mix(sunHorizonCol, vec3(1.42, 1.30, 1.18), max(isSea, 0.0) * smoothstep(32.0, 56.0, t));
                vec3 directSun = localSunCol * sunAtt * powder * 1.52;

                vec3 skyAmbTop = mix(vec3(0.068, 0.125, 0.26), vec3(0.008, 0.013, 0.036), interiorMask);
                vec3 skyAmbBot = vec3(0.007, 0.012, 0.032);
                vec3 ambient = mix(skyAmbBot, skyAmbTop, hNorm) * (0.24 + 0.76 * exp(-sunOD * 0.22));

                vec3 lightningScatter = vec3(0.0);
                if (anyStrike) {
                    for (int k = 0; k < 4; k++) {
                        if (strikes[k].env > 0.01) {
                            vec3 axis = strikes[k].b - strikes[k].a;
                            float along = clamp(dot(p - strikes[k].a, axis) / dot(axis, axis), 0.0, 1.0);
                            vec3 toL = strikes[k].a + axis * along - p;
                            float d2 = dot(toL, toL);
                            float invSq = 1.0 / (0.52 + d2 * 0.76);
                            invSq *= smoothstep(0.006, 0.028, strikes[k].env * invSq);
                            if (invSq > 0.0) {
                                float ld = sqrt(d2);
                                vec3 lDir = toL / max(ld, 1e-4);
                                vec3 sp = p + lDir * (ld * 0.42);
                                float sh, si, ss;
                                float sm = macroCloud(sp, t, camPos, seaFade, act3Seal, sh, si, ss);
                                float lOD = 0.0;
                                if (sm > 0.005) {
                                    float lDens = (transmittance > 0.14) ? sampleCloudDensity(sp, t, sm, sh, ss, -1.0, false) : sm * 2.2;
                                    lOD = lDens * (ld * 0.62);
                                }
                                float lScatter = exp(-lOD * 0.50) + 0.30 * exp(-lOD * 0.15);
                                float lPhase = mix(0.35, hg(dot(rd, lDir), 0.45), 0.50);
                                lightningScatter += strikes[k].col * strikes[k].env * invSq * lScatter * lPhase * 2.4;
                            }
                        }
                    }
                }

                vec3 scatterCol = directSun + ambient + lightningScatter;
                float sigma = dens * 0.98;
                float stepTrans = exp(-sigma * dt);
                float stepOp = transmittance * (1.0 - stepTrans);
                float nearW = stepOp * transmittance * transmittance;
                cloudLight += scatterCol * stepOp;
                cloudDistSum += tSample * stepOp;
                nearDistSum += tSample * nearW;
                nearOpSum += nearW;
                transmittance *= stepTrans;
            }
            tCur += dt;
        }
    }

    // Trace the water-to-sun ray independently of the camera. Concentrate
    // samples around the storm, skipping the air below its lowest shelf.
    float tau = 0.;
    if(hitsOcean && transmittance>.001){
        vec3 water = camPos + rd*maxDist;
        float centre = -dot(water.xz,sunDir.xz);
        float start = max(0.,max(centre-16.,raySphere(water,sunDir,EARTH_C,R_E+.75).y));
        float stepLen = (centre+16.-start)/32.;
        if(stepLen>0.) for(int j=0;j<32;j++){
            vec3 q = water+sunDir*(start+(float(j)+.5)*stepLen);
            float h,m,sea;
            float cover = macroCloud(q,t,camPos,seaFade,act3Seal,h,m,sea);
            tau += sampleCloudDensity(q,t,cover,h,sea,0.,false)*stepLen*.98;
            if(tau>8.) break;
        }
    }
    float transOut = transmittance * smoothstep(cutoff, 2.5*cutoff, transmittance);
    fragCloud = vec4(max(cloudLight, vec3(0.0)), clamp(transOut, 0.0, 1.0));
    fragDepth = vec4(
        clamp(cloudDistSum / 265.0, 0.0, 1.0),
        exp(-tau),
        clamp(nearDistSum / 265.0, 0.0, 1.0),
        clamp(nearOpSum, 0.0, 1.0)
    );
}
