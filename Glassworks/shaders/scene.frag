#version 450 core
#include "common.glsl"

layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 oColor; // rgb = linear HDR, a = ray distance for DOF

layout(binding = 0) uniform sampler2D uCausticMap;

uniform float uTime;
uniform vec2  uResolution;

const vec2 CAUSTIC_MIN  = vec2(-1.45, -0.85);
const vec2 CAUSTIC_SIZE = vec2(2.30, 2.30);

vec3 sampleCaustic(vec2 xz) {
    vec2 uv = (xz - CAUSTIC_MIN) / CAUSTIC_SIZE;
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec3(0.0);
    return texture(uCausticMap, uv).rgb;
}

// Procedural multi-pane arched clerestory workshop window + soft studio bounce for authentic glass refraction
vec3 sampleClerestorySky(vec3 rd, float skyI) {
    // Soft dark workshop ambient gradient (never pure pitch black void)
    vec3 amb = mix(vec3(0.012, 0.013, 0.017), vec3(0.026, 0.030, 0.038), clamp(rd.y * 0.5 + 0.5, 0.0, 1.0));
    // Subtle warm workshop bounce from left/furnace side
    float warmSide = pow(max(dot(rd, normalize(vec3(-0.78, 0.22, -0.58))), 0.0), 3.0);
    amb += vec3(0.14, 0.055, 0.018) * warmSide;

    // Tall atelier window positioned roughly along skylight direction
    vec3 winDir = normalize(vec3(0.62, 0.56, -0.45));
    vec3 wR = normalize(cross(vec3(0.0, 1.0, 0.0), winDir));
    vec3 wU = cross(wR, winDir);

    float fwd = dot(rd, winDir);
    if (fwd <= 0.1) return amb;

    vec2 p = vec2(dot(rd, wR), dot(rd, wU)) / fwd;
    // Soft-edged window mullions so refractions stay anti-aliased
    float paneX = smoothstep(0.016, 0.032, abs(fract(p.x * 2.2 + 0.5) - 0.5));
    float paneY = smoothstep(0.016, 0.032, abs(fract(p.y * 1.6 + 0.5) - 0.5));
    float inBox = smoothstep(0.46, 0.40, abs(p.x)) * smoothstep(0.62, 0.54, abs(p.y));
    float mullion = paneX * paneY;

    vec3 skyCol = mix(vec3(0.68, 0.80, 0.98), vec3(1.18, 1.28, 1.42), clamp(p.y + 0.5, 0.0, 1.0));
    float sunDot = pow(max(dot(rd, normalize(winDir + vec3(0.05, 0.10, 0.0))), 0.0), 36.0);
    vec3 winGlow = (skyCol * (2.4 * inBox * mullion) + vec3(4.2, 4.0, 3.8) * sunDot * inBox) * skyI;
    return amb + winGlow;
}

// Camera choreography across 4 acts (0..72s)
void getCamera(float t, out vec3 ro, out vec3 ta, out float fov, out float focusDist, out float aperture) {
    // Act I (0-18s): Angled 3/4 view showing blowpipe emerging from fiery furnace arch into molten gather
    vec3 ro1a = vec3(1.12, 0.80, 0.62);
    vec3 ta1a = vec3(-0.24, 0.58, -0.82);

    vec3 ro1b = vec3(0.95, 0.66, 0.98);
    vec3 ta1b = vec3(-0.10, 0.48, -0.22);

    // Act II (18-36s): Pulled back cleanly so full vessel + blowpipe attachment never crop
    vec3 ro2a = vec3(-0.62, 0.62, 1.56);
    vec3 ta2a = vec3(0.00, 0.36, 0.00);

    vec3 ro2b = vec3(0.66, 0.58, 1.54);
    vec3 ta2b = vec3(-0.04, 0.34, 0.02);

    // Act III (36-56s): Crystal vessel on right + sweeping rainbow caustic carpet on oak & jacks
    vec3 ro3a = vec3(0.58, 0.78, 1.48);
    vec3 ta3a = vec3(-0.24, 0.22, 0.12);

    vec3 ro3b = vec3(-0.06, 0.70, 1.58);
    vec3 ta3b = vec3(-0.20, 0.24, 0.10);

    // Act IV (56-72s): Uncropped macro still life with vessel cleanly separated from furnace bokeh
    vec3 ro4  = vec3(0.74, 0.44, 1.44);
    vec3 ta4  = vec3(-0.16, 0.29, 0.04);

    float w1 = qstep(2.0, 16.5, t);
    float w2a = qstep(17.5, 26.5, t);
    float w2b = qstep(26.5, 35.5, t);
    float w3a = qstep(35.5, 46.0, t);
    float w3b = qstep(46.0, 56.0, t);
    float w4  = qstep(55.5, 63.0, t);

    ro = mix(ro1a, ro1b, w1);
    ta = mix(ta1a, ta1b, w1);
    ro = mix(ro, ro2a, w2a);
    ta = mix(ta, ta2a, w2a);
    ro = mix(ro, ro2b, w2b);
    ta = mix(ta, ta2b, w2b);
    ro = mix(ro, ro3a, w3a);
    ta = mix(ta, ta3a, w3a);
    ro = mix(ro, ro3b, w3b);
    ta = mix(ta, ta3b, w3b);
    ro = mix(ro, ro4, w4);
    ta = mix(ta, ta4, w4);

    // Subtle slow breathing push-in during Act IV macro hold
    float drift = qstep(61.0, 71.5, t);
    ro += vec3(-0.04, -0.01, -0.07) * drift;
    ta += vec3(-0.02, 0.01, 0.0) * drift;

    fov = mix(0.84, 0.74, qstep(35.0, 62.0, t));
    focusDist = length(ta - ro);
    aperture = mix(0.25, 1.15, qstep(52.0, 62.0, t));
}

// Fast GGX specular term
float ggxSpec(vec3 N, vec3 V, vec3 L, float rough) {
    vec3 H = normalize(V + L);
    float ndh = max(dot(N, H), 0.0);
    float ndl = max(dot(N, L), 0.0);
    float ndv = max(dot(N, V), 0.001);
    float a = rough * rough;
    float a2 = a * a;
    float d = ndh * ndh * (a2 - 1.0) + 1.0;
    float D = a2 / (PI * d * d + 1e-5);
    float k = (rough + 1.0);
    k = (k * k) * 0.125;
    float G = (ndl / (ndl * (1.0 - k) + k)) * (ndv / (ndv * (1.0 - k) + k));
    return D * G / (4.0 * ndv * ndl + 1e-4) * ndl;
}

// Glory hole furnace interior radiance (3D recessed firebrick tunnel + swirling flames)
vec3 shadeFurnaceInterior(vec3 ro, vec3 rd, float t, float furnI) {
    // Trace inside recessed arch tunnel z in [-1.82 .. -2.55]
    float dz = min(rd.z, -0.001);
    float tEntry = (-1.82 - ro.z) / dz;
    float tBack  = (-2.55 - ro.z) / dz;
    // Check if ray hits curved tunnel wall before reaching back dome
    float stepLen = (tBack - tEntry) / 8.0;
    for (int i = 1; i <= 7; i++) {
        vec3 pt = ro + rd * (tEntry + stepLen * float(i));
        vec2 dm = pt.xy - FURNACE_POS.xy;
        float wallD = (pt.y >= FURNACE_POS.y) ? (length(dm) - 0.39) : (max(abs(dm.x) - 0.39, FURNACE_POS.y - 0.35 - pt.y));
        if (wallD > 0.0) {
            // Glowing vitrified brick tunnel courses inside mouth
            float ring = fract(pt.z * 6.5);
            float mortar = smoothstep(0.0, 0.08, ring) * smoothstep(1.0, 0.92, ring);
            float depthFade = clamp((pt.z + 1.82) / -0.73, 0.0, 1.0);
            float brickT = mix(1180.0, 1850.0, depthFade) * (0.88 + 0.14 * mortar);
            return blackbody(brickT) * (1.6 + 2.4 * depthFade) * furnI;
        }
    }
    vec3 p = ro + rd * max(tBack, 0.0);
    float swirl = fbm2(p.xy * 4.5 + vec2(sin(t * 0.4) * 0.3, -t * 1.1));
    float flame = fbm2(p.xy * 8.2 + vec2(0.0, -t * 2.1));
    float radDist = length(p.xy - FURNACE_POS.xy);
    float coreTemp = 2150.0 - 580.0 * clamp(radDist * 1.5, 0.0, 1.0) + 460.0 * (swirl - 0.45) + 250.0 * flame;
    float power = (3.4 + 2.8 * swirl + 1.6 * flame) * furnI;
    return blackbody(coreTemp) * power;
}

// Analytic soft shadow on bench from vessel & tools
float benchShadow(vec3 p, vec3 lightDir, vec3 basePos, mat3 invRotMat, vec4 params) {
    // Check vessel shadow ray against bounding sphere + SDF
    vec3 center;
    float radius;
    getVesselBounds(basePos, transpose(invRotMat), params, center, radius);
    vec2 hs = intersectSphere(p + lightDir * 0.01, lightDir, center, radius);
    float vis = 1.0;
    if (hs.y > 0.0) {
        float tCur = max(hs.x, 0.01);
        float minD = 1.0;
        for (int i = 0; i < 24; i++) {
            vec3 q = p + lightDir * tCur;
            float d = sdVesselWorld(q, basePos, invRotMat, params);
            if (d < 0.0) {
                // Crystal glass casts partial shadow (focuses stolen light into caustics!)
                float cool = params.z;
                vis = mix(0.08, 0.26, cool);
                break;
            }
            minD = min(minD, d / max(tCur, 0.1));
            tCur += clamp(d * 0.65, 0.015, 0.06);
            if (tCur > hs.y) break;
        }
        if (vis > 0.99) vis = smoothstep(0.0, 0.08, minD);
    }
    // Steel tools shadow check
    float td = 0.02;
    for (int i = 0; i < 12; i++) {
        int pm;
        float dTool = min(sdJacks(p + lightDir * td, pm), sdMarver(p + lightDir * td));
        if (dTool < 0.002) { vis *= 0.12; break; }
        vis *= smoothstep(0.0, 0.04, dTool + 0.004);
        td += max(dTool * 0.7, 0.02);
        if (td > 0.45) break;
    }
    return clamp(vis, 0.05, 1.0);
}

// Shade the charred oak workbench surface
vec3 shadeOakBench(vec3 p, vec3 V, float t, vec3 basePos, mat3 invRotMat, vec4 params, vec3 pipeTip) {
    // Plank segmentation running along X
    float plankW = 0.24;
    float plankZ = p.z / plankW;
    float plankId = floor(plankZ);
    float seamDist = abs(fract(plankZ) - 0.5);
    float seam = smoothstep(0.468, 0.496, seamDist);
    float pHash = hash12(vec2(plankId, 17.3));

    // Distance-attenuated anisotropic oak grain (zero sub-pixel aliasing!)
    float distFade = exp(-length(p.xz) * 0.12);
    vec2 gUV = vec2(p.x * 1.4 + pHash * 19.0, p.z * 16.0 + pHash * 7.0);
    float warp = fbm2(vec2(p.x * 1.1 + pHash * 5.0, p.z * 3.2));
    float rings = sin((gUV.y + 4.4 * warp) * 3.0);
    float fineFibers = vnoise2(vec2(p.x * 5.5, p.z * 36.0 + warp * 5.0));
    float grain = 0.5 + 0.5 * rings;
    grain = mix(grain, fineFibers, 0.30 * distFade);

    // Scorched/charred dark oak patina around central hot work area
    float charMask = exp(-dot(p.xz - vec2(-0.08, 0.08), p.xz - vec2(-0.08, 0.08)) * 0.72);
    charMask = clamp(charMask * 0.85 + 0.22 * fbm2(p.xz * 2.2 + 3.1), 0.0, 1.0);

    vec3 rawOak = mix(vec3(0.050, 0.030, 0.017), vec3(0.112, 0.070, 0.039), grain);
    rawOak *= (0.86 + 0.28 * pHash);
    vec3 charredOak = mix(rawOak, vec3(0.015, 0.011, 0.009), charMask * 0.78);
    charredOak *= (1.0 - 0.85 * seam);

    // Smooth bump normal from oak grain & plank bevel
    float eps = 0.004;
    float gx = (vnoise2(vec2((p.x + eps) * 5.5, p.z * 36.0 + warp * 5.0)) - fineFibers) * distFade;
    float gz = (sin(((p.z + eps) * 16.0 + 4.4 * warp) * 3.0) - rings) * distFade;
    float seamGrad = sign(fract(plankZ) - 0.5) * seam * 0.42;
    vec3 N = normalize(vec3(-gx * 0.08, 1.0, -(gz * 0.06 + seamGrad)));

    float rough = mix(0.54, 0.30, grain) + 0.22 * charMask;
    rough = clamp(rough, 0.22, 0.84);

    vec3 col = vec3(0.0);

    // 1. Focused cool skylight shaft
    vec3 skyDir = getSkylightDir(t);
    float skyI = getSkylightIntensity(t);
    float spotR = length(p.xz - vec2(-0.22, 0.14));
    float spotBeam = exp(-spotR * spotR * 0.55);
    float sh = benchShadow(p, skyDir, basePos, invRotMat, params);
    float ndlSky = max(dot(N, skyDir), 0.0);
    vec3 skyCol = vec3(0.92, 0.96, 1.06) * (skyI * spotBeam);
    col += charredOak * skyCol * (ndlSky * sh / PI) * 2.1;
    col += skyCol * ggxSpec(N, V, skyDir, rough) * sh * mix(0.045, 0.018, charMask);

    // 2. Real continuous spectral photon caustics from Jacobian mesh splat!
    vec3 caustic = sampleCaustic(p.xz);
    // Preserve spectral purity in micro-sheen & diffuse reflection across dark charred oak
    vec3 causSurface = mix(charredOak * 2.8, vec3(0.28), 0.36);
    col += causSurface * caustic * 1.65;
    col += caustic * ggxSpec(N, V, skyDir, rough * 0.72) * 0.55;

    // 3. Warm Glory Hole Furnace area illumination
    float furnI = getFurnaceIntensity(t);
    vec3 toFurn = FURNACE_POS - p;
    float furnDist = length(toFurn);
    vec3 furnL = toFurn / furnDist;
    float furnAtten = furnI * 4.5 / (1.0 + furnDist * furnDist * 0.65);
    float ndlFurn = max(dot(N, furnL), 0.0);
    vec3 furnCol = blackbody(1550.0) * furnAtten;
    float shFurn = benchShadow(p, furnL, basePos, invRotMat, params);
    col += charredOak * furnCol * (ndlFurn * shFurn / PI) * 1.4;
    col += furnCol * ggxSpec(N, V, furnL, rough) * shFurn * 0.045;

    // 4. Molten gather radiant proximity glow on oak bench (Act I-II)
    float hot = 1.0 - params.z;
    if (hot > 0.01) {
        vec3 toMolten = (basePos + vec3(0.0, 0.12, 0.0)) - p;
        float mDist = length(toMolten);
        vec3 mL = toMolten / max(mDist, 0.01);
        float mAtten = hot * 1.6 / (0.12 + mDist * mDist * 2.8);
        vec3 mCol = blackbody(1420.0) * mAtten;
        col += charredOak * mCol * max(dot(N, mL), 0.0) * 1.2;
        col += mCol * ggxSpec(N, V, mL, rough) * 0.055;
    }

    // Subtle cool studio fill so darkest shadows hold texture
    col += charredOak * vec3(0.025, 0.032, 0.045);

    return col;
}

// Shade the refractory brick furnace back wall (z = -1.82)
vec3 shadeFurnaceWall(vec3 ro, vec3 rd, float tHit, float t, float furnI) {
    vec3 p = ro + rd * tHit;
    vec2 dMouth = p.xy - FURNACE_POS.xy;
    // Arched opening: circle top + flat hearth below y=0.34
    float archR = 0.40;
    float inArch = (p.y >= FURNACE_POS.y)
        ? (length(dMouth) - archR)
        : (max(abs(dMouth.x) - archR, FURNACE_POS.y - 0.36 - p.y));

    if (inArch < 0.0) {
        return shadeFurnaceInterior(ro, rd, t, furnI);
    }

    // Cast-iron arched collar around mouth
    if (inArch < 0.065) {
        vec3 iron = vec3(0.028, 0.026, 0.027);
        float edgeHot = exp(-inArch * 42.0);
        vec3 collarGlow = blackbody(1050.0) * edgeHot * furnI * 0.85;
        vec3 N = normalize(vec3(normalize(dMouth) * 0.35, 1.0));
        float rim = pow(max(dot(N, normalize(vec3(0.0, 0.0, 1.0))), 0.0), 3.0);
        return iron * (0.4 + 0.6 * rim) + collarGlow;
    }

    // Refractory firebrick courses with mortar
    vec2 bp = p.xy * vec2(4.2, 8.8);
    float row = floor(bp.y);
    bp.x += 0.5 * mod(row, 2.0);
    vec2 cell = fract(bp);
    float bId = hash12(vec2(floor(bp.x), row));
    float mortar = step(0.07, cell.x) * step(0.10, cell.y);
    float tex = fbm2(p.xy * 11.0 + bId * 17.0);

    vec3 brickCol = mix(vec3(0.055, 0.025, 0.016), vec3(0.11, 0.052, 0.028), tex) * (0.75 + 0.45 * bId);
    vec3 mortarCol = vec3(0.035, 0.030, 0.026);
    vec3 baseCol = mix(mortarCol, brickCol, mortar);

    // Soot darkening high on wall, warm radiative spill around mouth
    float soot = smoothstep(0.6, 2.2, p.y);
    baseCol *= (1.0 - 0.65 * soot);
    float spill = exp(-max(inArch, 0.0) * 3.8) * furnI;
    return baseCol * (0.18 + 2.4 * spill) + blackbody(1250.0) * spill * 0.16;
}

// Compute tool SDF + material id across steel jacks, marver, blowpipe
float mapWorkshopTools(vec3 p, vec3 pipeTip, vec3 pipeCollar, float pipeRetract, out int matId) {
    int jMat;
    float dJ = sdJacks(p, jMat) * 0.68;
    float dM = sdMarver(p);
    float dP = sdBlowpipe(p, pipeTip, pipeCollar, pipeRetract);

    float d = dJ;
    matId = jMat; // 1 = steel jacks, 2 = brass/twine grip
    if (dM < d) { d = dM; matId = 3; } // 3 = oiled steel marver
    if (dP < d) { d = dP; matId = 4; } // 4 = iron blowpipe
    return d;
}

vec3 calcToolNormal(vec3 p, vec3 pipeTip, vec3 pipeCollar, float pipeRetract) {
    const float e = 0.0008;
    int m;
    vec2 k = vec2(1.0, -1.0);
    return normalize(
        k.xyy * mapWorkshopTools(p + k.xyy * e, pipeTip, pipeCollar, pipeRetract, m) +
        k.yyx * mapWorkshopTools(p + k.yyx * e, pipeTip, pipeCollar, pipeRetract, m) +
        k.yxy * mapWorkshopTools(p + k.yxy * e, pipeTip, pipeCollar, pipeRetract, m) +
        k.xxx * mapWorkshopTools(p + k.xxx * e, pipeTip, pipeCollar, pipeRetract, m)
    );
}

vec3 shadeTool(vec3 p, vec3 N, vec3 V, int matId, float t, vec3 pipeTip, vec4 params) {
    vec3 skyDir = getSkylightDir(t);
    float skyI = getSkylightIntensity(t);
    float furnI = getFurnaceIntensity(t);
    vec3 furnL = normalize(FURNACE_POS - p);

    vec3 albedo = vec3(0.55, 0.56, 0.58);
    float rough = 0.22;
    float metal = 0.94;
    vec3 emit = vec3(0.0);

    if (matId == 1) {
        // Anisotropic brushed steel jacks
        float brush = vnoise2(vec2(p.x * 160.0, p.z * 28.0));
        albedo = vec3(0.58, 0.59, 0.62) * (0.88 + 0.22 * brush);
        rough = mix(0.18, 0.30, brush);
    } else if (matId == 2) {
        // Brass/twine grip collar
        float wrap = 0.5 + 0.5 * sin(p.x * 380.0);
        albedo = mix(vec3(0.28, 0.18, 0.08), vec3(0.55, 0.40, 0.16), wrap);
        rough = 0.42;
        metal = 0.65;
    } else if (matId == 3) {
        // Dark oiled steel marver plate
        albedo = vec3(0.16, 0.17, 0.19);
        rough = 0.16;
        metal = 0.92;
    } else {
        // Iron blowpipe shaft with hot glowing tip
        albedo = vec3(0.22, 0.21, 0.22);
        rough = 0.32;
        metal = 0.88;
        float tipDist = length(p - pipeTip);
        float tipGlow = exp(-tipDist * 16.0) * (1.0 - 0.85 * params.z);
        emit = blackbody(1180.0) * tipGlow * 1.4;
    }

    vec3 R = reflect(-V, N);
    vec3 envRef = sampleClerestorySky(R, skyI);
    float fres = mix(0.04, 0.92, pow(1.0 - max(dot(N, V), 0.0), 5.0));

    vec3 col = vec3(0.0);
    // Direct skylight + projected caustic onto low steel tools
    vec3 skyCol = vec3(0.92, 0.96, 1.05) * skyI;
    col += albedo * (1.0 - metal) * skyCol * max(dot(N, skyDir), 0.0) * 0.8;
    col += mix(vec3(1.0), albedo, metal) * skyCol * ggxSpec(N, V, skyDir, rough) * 1.1;
    // Project caustic onto elevated tool surface along skylight vector
    vec2 caustXZ = p.xz - skyDir.xz * (p.y / max(skyDir.y, 0.1));
    vec3 caus = sampleCaustic(caustXZ);
    col += albedo * caus * 2.2 + caus * ggxSpec(N, V, skyDir, rough) * 0.6;

    // Warm furnace reflection & rim highlight
    vec3 furnCol = blackbody(1600.0) * furnI * 1.4;
    col += albedo * (1.0 - metal) * furnCol * max(dot(N, furnL), 0.0) * 0.4;
    col += mix(vec3(1.0), albedo, metal) * furnCol * ggxSpec(N, V, furnL, rough) * 1.3;
    col += mix(vec3(0.04), albedo, metal) * envRef * fres * 0.65;

    return col + emit;
}

// Trace workshop environment (bench, tools, furnace wall, sky/window) WITHOUT glass vessel
vec3 traceWorkshop(vec3 ro, vec3 rd, float t, vec3 basePos, mat3 invRotMat, vec4 params, vec3 pipeTip, vec3 pipeCollar, out float outDist) {
    float skyI = getSkylightIntensity(t);
    float furnI = getFurnaceIntensity(t);

    // Handle rays exiting through bottom base of crystal vessel resting on y = 0 oak bench
    if (ro.y <= 0.003 && rd.y < -1e-4 && abs(ro.x) < 3.0 && ro.z > -1.84 && ro.z < 3.6) {
        outDist = 0.002;
        return shadeOakBench(vec3(ro.x, 0.0, ro.z), -rd, t, basePos, invRotMat, params, pipeTip);
    }

    // Analytic bench plane y = 0.0
    float tBench = (rd.y < -1e-4 && ro.y > 0.0) ? (-ro.y / rd.y) : 1e5;
    if (tBench < 0.0) tBench = 1e5;

    // Analytic back furnace wall z = -1.82 and enclosed left brick wall x = -2.45
    float tWall = (rd.z < -1e-4 && ro.z > -1.82) ? ((-1.82 - ro.z) / rd.z) : 1e5;
    if (tWall < 0.0) tWall = 1e5;

    float tLeft = (rd.x < -1e-4 && ro.x > -2.45) ? ((-2.45 - ro.x) / rd.x) : 1e5;
    if (tLeft < 0.0) tLeft = 1e5;

    float tMax = min(min(tBench, min(tWall, tLeft)), 14.0);

    // Raymarch workshop tools (only up to tMax)
    float tTool = 0.002;
    int hitMat = 0;
    bool hitTool = false;
    for (int i = 0; i < 42; i++) {
        if (tTool >= tMax) break;
        vec3 p = ro + rd * tTool;
        int m;
        float d = mapWorkshopTools(p, pipeTip, pipeCollar, params.w, m);
        if (d < 0.0012) {
            hitTool = true;
            hitMat = m;
            break;
        }
        tTool += clamp(d, 0.003, 0.14);
    }

    if (hitTool) {
        outDist = tTool;
        vec3 p = ro + rd * tTool;
        vec3 N = calcToolNormal(p, pipeTip, pipeCollar, params.w);
        return shadeTool(p, N, -rd, hitMat, t, pipeTip, params);
    }

    if (tBench <= tWall && tBench <= tLeft && tBench < 12.0) {
        vec3 p = ro + rd * tBench;
        if (p.x > -2.50 && p.x < 7.5 && p.z > -1.84 && p.z < 5.0) {
            outDist = tBench;
            return shadeOakBench(p, -rd, t, basePos, invRotMat, params, pipeTip);
        }
    }

    if (tWall <= tLeft && tWall < 12.0) {
        vec3 p = ro + rd * tWall;
        if (p.x > -2.50 && p.x < 8.5 && p.y >= 0.0 && p.y < 4.5) {
            outDist = tWall;
            return shadeFurnaceWall(ro, rd, tWall, t, furnI);
        }
    }

    if (tLeft < 12.0) {
        vec3 p = ro + rd * tLeft;
        if (p.y >= 0.0 && p.y < 4.5 && p.z > -1.85 && p.z < 5.0) {
            outDist = tLeft;
            // Matching weathered refractory brick courses on left workshop wall
            vec2 bp = vec2(p.z, p.y) * vec2(4.2, 8.8);
            float row = floor(bp.y);
            bp.x += 0.5 * mod(row, 2.0);
            vec2 cell = fract(bp);
            float bId = hash12(vec2(floor(bp.x), row));
            float mortar = smoothstep(0.04, 0.09, cell.x) * smoothstep(0.06, 0.11, cell.y);
            float tex = fbm2(p.zy * 8.0 + bId * 13.0);
            vec3 brickCol = mix(vec3(0.028, 0.016, 0.012), vec3(0.062, 0.032, 0.020), tex) * (0.78 + 0.38 * bId);
            vec3 baseCol = mix(vec3(0.018, 0.015, 0.014), brickCol, mortar);
            float fDist = length(FURNACE_POS - p);
            vec3 furnGlow = blackbody(1450.0) * (furnI * 1.6 / (1.0 + fDist * fDist * 0.65)) * max(dot(vec3(1,0,0), normalize(FURNACE_POS - p)), 0.0);
            return baseCol * (0.28 + furnGlow * 3.0);
        }
    }

    outDist = 12.0;
    return sampleClerestorySky(rd, skyI);
}

// Physical non-uniform cooling temperature of molten glass (K)
float glassTemperatureK(vec3 pWorld, vec3 basePos, mat3 invRotMat, vec4 params) {
    float cool = params.z;
    if (cool > 0.995) return 300.0;

    vec3 pLoc = invRotMat * (pWorld - basePos);
    float H = mix(0.36, 0.64, params.x);
    float u = clamp(pLoc.y / H, 0.0, 1.0);
    float r = length(pLoc.xz);

    // Thin upper lip cools earlier; thick solid base holds warm amber heart smoothly without hard rings
    float baseWeight = 1.0 - smoothstep(0.02, 0.65, u);
    float localCool = clamp((cool * 1.28) - baseWeight * 0.24, 0.0, 1.0);
    float hot = 1.0 - qstep(0.0, 1.0, localCool);

    // Subtle organic surface thermal veins while molten
    float veins = fbm2(vec2(atan(pLoc.z, pLoc.x) * 2.0, u * 4.0));
    float T = mix(300.0, 1440.0 + 180.0 * veins, hot);
    return T;
}

// Single-ray 3-band spectral refraction helper for RGSS glass supersampling
vec3 traceGlassRay(
    vec3 rd, vec3 pEntry, vec3 nEntry, float t,
    vec3 basePos, mat3 invRotMat, vec4 params, vec3 pipeTip, vec3 pipeCollar,
    vec3 vCenter, float vRadius, vec3 wls
) {
    float cool = params.z;
    float skyI = getSkylightIntensity(t);
    float furnI = getFurnaceIntensity(t);

    float nMid = glassIOR(545.0, cool);
    vec3 dummyRefr;
    float cosI0 = clamp(dot(-rd, nEntry), 0.0, 1.0);
    float Fr0 = fresnelDielectric(cosI0, 1.0 / nMid, dummyRefr, rd, nEntry);

    vec3 reflDir = reflect(rd, nEntry);
    float reflDist;
    vec3 reflCol = traceWorkshop(pEntry + nEntry * 0.002, reflDir, t, basePos, invRotMat, params, pipeTip, pipeCollar, reflDist);

    vec3 skyDir = getSkylightDir(t);
    vec3 furnL = normalize(FURNACE_POS - pEntry);
    reflCol += vec3(0.95, 0.98, 1.08) * skyI * ggxSpec(nEntry, -rd, skyDir, 0.025) * 0.60;
    reflCol += blackbody(1950.0) * furnI * ggxSpec(nEntry, -rd, furnL, 0.045) * 0.35;

    float Tloc = glassTemperatureK(pEntry, basePos, invRotMat, params);
    float moltenMix = smoothstep(560.0, 1350.0, Tloc);

    vec3 refrAccum = vec3(0.0);
    for (int k = 0; k < 3; k++) {
        // wls = (R, G, B) shifted per RGSS tap -> 12 effective spectral samples!
        float wl = wls[k];
        float ior = mix(glassIOR(545.0, cool), glassIOR(wl, cool), 0.42);
        vec3 rdK;
        float fr = fresnelDielectric(cosI0, 1.0 / ior, rdK, rd, nEntry);
        if (fr >= 0.999) {
            refrAccum[k] = reflCol[k];
            continue;
        }

        float trans = (1.0 - fr);
        vec3 p = pEntry + rdK * 0.0014 - nEntry * 0.0007;
        float medium = -1.0;
        float glassDist = 0.0;
        vec3 internalGlow = vec3(0.0);
        bool exited = false;
        int bounces = 0;

        for (int s = 0; s < 9; s++) {
            float segT = 0.0015;
            float prevSegT = 0.0;
            bool crossed = false;
            for (int mStep = 0; mStep < 96; mStep++) {
                vec3 pm = p + rdK * segT;
                vec3 dc = pm - vCenter;
                if (dot(dc, dc) > vRadius * vRadius * 1.15) {
                    if (medium > 0.0) {
                        p = pm;
                        exited = true;
                    }
                    break;
                }
                float d = sdVesselWorld(pm, basePos, invRotMat, params);
                if (medium * d < 0.0) {
                    crossed = true;
                    break;
                }
                prevSegT = segT;
                segT += clamp(abs(d) * 0.48, 0.0010, 0.020);
            }
            if (exited || !crossed) break;

            float ba = prevSegT, bb = segT;
            for (int bi = 0; bi < 4; bi++) {
                float bm = 0.5 * (ba + bb);
                float dm = sdVesselWorld(p + rdK * bm, basePos, invRotMat, params);
                if (medium * dm < 0.0) bb = bm;
                else ba = bm;
            }
            float hitT = 0.5 * (ba + bb);
            vec3 pHit = p + rdK * hitT;

            if (medium < 0.0) {
                glassDist += hitT;
                if (moltenMix > 0.01) {
                    vec3 pMid = mix(p, pHit, 0.5);
                    float Tm = glassTemperatureK(pMid, basePos, invRotMat, params);
                    float glowStrength = smoothstep(550.0, 1450.0, Tm);
                    float opticalDepth = 1.0 - exp(-hitT * mix(0.2, 8.5, glowStrength));
                    internalGlow += blackbody(Tm) * (glowStrength * 3.8 * opticalDepth) * trans;
                }
            }

            vec3 nOut = vesselNormalWorld(pHit, basePos, invRotMat, params);
            vec3 nFace = (medium > 0.0) ? nOut : -nOut;
            // Suppress chaotic multi-bounce TIR dispersion spread beyond bounce 3 (physical beam divergence)
            float curIor = mix(ior, nMid, smoothstep(2.0, 5.0, float(bounces)));
            float eta = (medium > 0.0) ? (1.0 / curIor) : curIor;

            vec3 rdNext;
            float FrBounce = fresnelDielectric(clamp(dot(-rdK, nFace), 0.0, 1.0), eta, rdNext, rdK, nFace);
            bounces++;
            if (FrBounce >= 0.999) {
                rdK = reflect(rdK, nFace);
                p = pHit + rdK * 0.0014 + nFace * 0.0007;
            } else {
                if (FrBounce > 0.03) {
                    vec3 rInt = reflect(rdK, nFace);
                    internalGlow += sampleClerestorySky(rInt, skyI) * (FrBounce * trans * 0.35);
                }
                trans *= (1.0 - FrBounce);
                rdK = rdNext;
                medium = -medium;
                p = pHit + rdK * 0.0014 - nFace * 0.0007;
            }
            if (trans < 0.015) break;
        }

        vec3 bg;
        float deepSpread = smoothstep(3.0, 7.0, float(bounces));
        if (exited || medium > 0.0) {
            float bgDist;
            vec3 sharpBg = traceWorkshop(p, rdK, t, basePos, invRotMat, params, pipeTip, pipeCollar, bgDist);
            // Deep multi-bounce paths blur smoothly across environment beam cone instead of 1px aliasing
            vec3 softEnv = mix(vec3(0.06, 0.04, 0.03), vec3(0.45, 0.52, 0.64), clamp(rdK.y * 0.5 + 0.5, 0.0, 1.0)) * skyI
                         + blackbody(1550.0) * furnI * (0.28 * pow(max(dot(rdK, normalize(FURNACE_POS - p)), 0.0), 2.0));
            bg = mix(sharpBg, softEnv, deepSpread);
        } else {
            bg = sampleClerestorySky(rdK, skyI) * 0.55;
        }

        vec3 absCoeff = mix(vec3(1.8, 3.8, 7.2), vec3(0.025, 0.006, 0.012), cool);
        vec3 beer = exp(-absCoeff * glassDist);
        refrAccum[k] = bg[k] * beer[k] * trans + internalGlow[k];
    }

    if (moltenMix > 0.02) {
        float coreEdge = pow(cosI0, 0.72);
        vec3 radCore = blackbody(Tloc + 260.0 * coreEdge) * (2.4 * moltenMix * (0.40 + 0.75 * coreEdge));
        refrAccum = mix(refrAccum, radCore, moltenMix * 0.65);
    }

    return mix(refrAccum, reflCol, Fr0);
}

// Volumetric skylight Tyndall beam + floating furnace embers / dust motes
vec3 addAtmosphere(vec3 ro, vec3 rd, float maxDist, float t, float skyI, float furnI) {
    vec3 atm = vec3(0.0);

    // 1. Subtle volumetric skylight shaft in Act III-IV
    float shaftActive = qstep(30.0, 39.0, t);
    if (shaftActive > 0.01) {
        vec3 skyDir = getSkylightDir(t);
        float cosTheta = dot(rd, skyDir);
        float phase = 0.25 + 0.75 * pow(max(0.0, 0.5 + 0.5 * cosTheta), 3.0);
        float marchMax = min(maxDist, 3.5);
        float sum = 0.0;
        for (int i = 0; i < 8; i++) {
            float s = (float(i) + 0.5) / 8.0 * marchMax;
            vec3 p = ro + rd * s;
            // Distance to beam axis passing through (-0.1, 0.22, 0.05) along skyDir
            vec3 rel = p - vec3(-0.10, 0.22, 0.05);
            vec3 perp = rel - skyDir * dot(rel, skyDir);
            float beam = exp(-dot(perp, perp) * 2.4) * smoothstep(-0.05, 0.25, p.y);
            float dust = 0.75 + 0.35 * vnoise3(p * 3.8 + vec3(0.0, -t * 0.08, 0.0));
            sum += beam * dust;
        }
        atm += vec3(0.68, 0.80, 1.02) * (sum / 8.0) * marchMax * phase * shaftActive * skyI * 0.042;
    }

    // 2. Drifting furnace embers (strongest in Act I-II, faint bokeh sparks in III-IV)
    float emberFade = mix(1.0, 0.35, qstep(32.0, 50.0, t));
    for (int i = 0; i < 24; i++) {
        float fi = float(i);
        vec3 seed = vec3(hash12(vec2(fi, 1.1)), hash12(vec2(fi, 2.7)), hash12(vec2(fi, 4.3)));
        float life = fract(seed.y + t * (0.09 + 0.06 * seed.x));
        vec3 ep = vec3(
            mix(-0.78, 0.38, seed.x) + 0.14 * sin(t * 0.9 + fi * 1.7),
            0.08 + life * 1.35,
            mix(-1.65, 0.35, seed.z) + 0.10 * cos(t * 0.7 + fi * 2.3)
        );
        float tProj = dot(ep - ro, rd);
        if (tProj > 0.1 && tProj < maxDist) {
            float d2 = dot(ep - (ro + rd * tProj), ep - (ro + rd * tProj));
            float sz = mix(0.0035, 0.0065, seed.z);
            float glow = exp(-d2 / (sz * sz));
            float flicker = 0.45 + 0.55 * sin(t * 6.5 + fi * 4.1);
            float env = sin(PI * life);
            atm += blackbody(1550.0 + 400.0 * seed.x) * glow * env * flicker * emberFade * furnI * 1.8;
        }
    }

    return atm;
}

void main() {
    float t = uTime;
    vec3 ro, ta;
    float fov, focusDist, aperture;
    getCamera(t, ro, ta, fov, focusDist, aperture);

    vec3 fwd = normalize(ta - ro);
    vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, fwd);

    vec2 ndc = vUv * 2.0 - 1.0;
    ndc.x *= uResolution.x / uResolution.y;
    vec3 rd = normalize(fwd + (ndc.x * right + ndc.y * up) * tan(0.5 * fov));

    vec3 basePos;
    mat3 rotMat, invRotMat;
    vec4 params;
    vec3 pipeTip, pipeCollar;
    getVesselState(t, basePos, rotMat, invRotMat, params, pipeTip, pipeCollar);

    // Subtle convective heat shimmer above furnace mouth & hot gather in Act I-II
    float heatAmount = (1.0 - params.z) * getFurnaceIntensity(t);
    if (heatAmount > 0.05) {
        vec3 plume = vec3(-0.25, 0.65, -0.75);
        float dPlume = length(cross(rd, plume - ro));
        float sh = vnoise2(vec2(ndc.x * 9.0, ndc.y * 6.0 - t * 2.6)) - 0.5;
        rd = normalize(rd + (right * sh + up * (sh * 0.6)) * 0.0022 * heatAmount * exp(-dPlume * 1.4));
    }

    vec3 vCenter;
    float vRadius;
    getVesselBounds(basePos, rotMat, params, vCenter, vRadius);

    // Primary bounding sphere test for the glass vessel
    vec2 hitSph = intersectSphere(ro, rd, vCenter, vRadius);
    float tGlass = 1e5;
    bool hitGlass = false;
    vec3 pGlass = vec3(0.0);

    if (hitSph.y > 0.0) {
        float tCur = max(hitSph.x, 0.01);
        float prevT = tCur;
        for (int i = 0; i < 72; i++) {
            vec3 p = ro + rd * tCur;
            float d = sdVesselWorld(p, basePos, invRotMat, params);
            if (d < 0.0) {
                float a = prevT, b = tCur;
                for (int bi = 0; bi < 4; bi++) {
                    float m = 0.5 * (a + b);
                    if (sdVesselWorld(ro + rd * m, basePos, invRotMat, params) < 0.0) b = m;
                    else a = m;
                }
                tGlass = 0.5 * (a + b);
                pGlass = ro + rd * tGlass;
                hitGlass = true;
                break;
            }
            if (d < 0.00025) {
                tGlass = tCur;
                pGlass = p;
                hitGlass = true;
                break;
            }
            prevT = tCur;
            tCur += clamp(d * 0.52, 0.0012, 0.024);
            if (tCur > hitSph.y) break;
        }
    }

    float tWorld;
    vec3 worldCol = traceWorkshop(ro, rd, t, basePos, invRotMat, params, pipeTip, pipeCollar, tWorld);

    vec3 finalCol = worldCol;
    float hitDist = tWorld;

    if (hitGlass && tGlass < tWorld) {
        // 4x Rotated-Grid Supersampling (RGSS) + shifted RGB wavelengths (12 effective spectral samples)
        // Eliminates edge/rib aliasing and discrete wavelength dots completely
        const vec2 RGSS[4] = vec2[4](
            vec2(-0.375, -0.125),
            vec2( 0.125, -0.375),
            vec2(-0.125,  0.375),
            vec2( 0.375,  0.125)
        );
        const vec3 SHIFT_WL[4] = vec3[4](
            vec3(625.0, 530.0, 442.0),
            vec3(640.0, 545.0, 458.0),
            vec3(655.0, 560.0, 472.0),
            vec3(612.0, 520.0, 488.0)
        );
        float tanHalf = tan(0.5 * fov);
        float aspect = uResolution.x / uResolution.y;
        vec3 sumGlass = vec3(0.0);
        for (int ss = 0; ss < 4; ss++) {
            vec2 suv = vUv + RGSS[ss] / uResolution;
            vec2 sndc = suv * 2.0 - 1.0;
            sndc.x *= aspect;
            vec3 srd = normalize(fwd + (sndc.x * right + sndc.y * up) * tanHalf);
            // Fast sub-pixel raymarch near known tGlass
            float sCur = max(tGlass - 0.035, 0.01);
            float sPrev = sCur;
            bool sHit = false;
            vec3 spGlass = pGlass;
            for (int m = 0; m < 28; m++) {
                vec3 p = ro + srd * sCur;
                float d = sdVesselWorld(p, basePos, invRotMat, params);
                if (d < 0.0) {
                    float a = sPrev, b = sCur;
                    for (int bi = 0; bi < 4; bi++) {
                        float mid = 0.5 * (a + b);
                        if (sdVesselWorld(ro + srd * mid, basePos, invRotMat, params) < 0.0) b = mid;
                        else a = mid;
                    }
                    spGlass = ro + srd * 0.5 * (a + b);
                    sHit = true;
                    break;
                }
                sPrev = sCur;
                sCur += clamp(d * 0.52, 0.0010, 0.015);
                if (sCur > tGlass + 0.08) break;
            }
            if (sHit) {
                vec3 sn = vesselNormalWorld(spGlass, basePos, invRotMat, params);
                sumGlass += traceGlassRay(srd, spGlass, sn, t, basePos, invRotMat, params, pipeTip, pipeCollar, vCenter, vRadius, SHIFT_WL[ss]);
            } else {
                float dummyD;
                sumGlass += traceWorkshop(ro, srd, t, basePos, invRotMat, params, pipeTip, pipeCollar, dummyD);
            }
        }
        finalCol = sumGlass * 0.25;
        hitDist = tGlass;
    }

    finalCol += addAtmosphere(ro, rd, hitDist, t, getSkylightIntensity(t), getFurnaceIntensity(t));

    // Store linear HDR color + signed Circle-of-Confusion-friendly depth distance in alpha
    oColor = vec4(max(finalCol, vec3(0.0)), hitDist);
}
