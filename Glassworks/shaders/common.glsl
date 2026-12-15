// Clean-room shared optical, procedural & geometric definitions for Glassworks

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;

// Quintic smoothstep for C2 continuity
float qstep(float a, float b, float x) {
    float t = clamp((x - a) / (b - a), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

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

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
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

float fbm2(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
        v += a * vnoise2(p);
        p = m * p * 2.03 + vec2(13.1, 7.7);
        a *= 0.5;
    }
    return v;
}

float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i);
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
    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);
    return mix(nxy0, nxy1, u.z);
}

// Physical Planckian blackbody color normalized for linear HDR rendering
vec3 blackbody(float tempK) {
    float T = max(tempK, 550.0);
    // hc / (lambda * k) for 640nm, 540nm, 460nm
    vec3 c = vec3(22480.0, 26644.0, 31278.0);
    vec3 ex = exp(min(c / T, vec3(40.0))) - 1.0;
    vec3 rad = 1.0 / max(ex, vec3(1e-5));
    // Normalize relative to peak red channel at given T so caller scales HDR energy
    float peak = max(rad.r, 1e-8);
    return rad / peak;
}

// Workshop anchor coordinates
const vec3 FURNACE_POS = vec3(-0.55, 0.72, -1.82);

// Skylight direction (points FROM scene TOWARD light source)
vec3 getSkylightDir(float t) {
    // Sweeps gently across Act III (36..56s) to animate caustic fans across the oak bench
    float sweep = qstep(35.0, 56.0, t) * 0.42 - 0.14;
    float az = 0.62 + sweep; // upper-right-back lighting -> caustics cast toward front-left
    float el = 0.64 + 0.05 * sin(t * 0.12);
    return normalize(vec3(cos(az) * cos(el), sin(el), -sin(az) * cos(el)));
}

float getSkylightIntensity(float t) {
    return 0.08 + 1.15 * qstep(28.0, 38.0, t);
}

float getFurnaceIntensity(float t) {
    // Blazing in Act I-II, warm ambient hearth in Act III-IV
    return mix(1.0, 0.48, qstep(28.0, 40.0, t));
}

// Build orthonormal basis from up vector and spin angle
mat3 buildVesselRot(vec3 upDir, float spin) {
    vec3 yAxis = normalize(upDir);
    vec3 ref = (abs(yAxis.x) < 0.9) ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    vec3 x0 = normalize(cross(yAxis, ref));
    vec3 z0 = cross(x0, yAxis);
    float cs = cos(spin), sn = sin(spin);
    vec3 xAxis = x0 * cs + z0 * sn;
    vec3 zAxis = -x0 * sn + z0 * cs;
    return mat3(xAxis, yAxis, zAxis);
}

// Compute vessel world pose & shaping parameters deterministically from time t
void getVesselState(
    float t,
    out vec3 basePos,
    out mat3 rotMat,
    out mat3 invRotMat,
    out vec4 params, // x: inflate, y: flute, z: cool, w: pipeRetract
    out vec3 pipeTip,
    out vec3 pipeCollar
) {
    float emerge = qstep(1.2, 13.5, t);
    float upright = qstep(18.5, 33.2, t);
    float pipeRetract = qstep(33.6, 36.2, t);

    float inflate = qstep(18.5, 29.0, t);
    float flute = qstep(21.5, 31.8, t);
    float cool = qstep(19.5, 35.2, t);

    params = vec4(inflate, flute, cool, pipeRetract);

    // Smooth analytic integral of spin rate: steady 1.65 rad/s until t=29, smoothly stopping by t=34
    float spinConst = min(t, 29.0) * 1.65;
    float uStop = clamp((t - 29.0) / 5.0, 0.0, 1.0);
    float spinStop = 5.0 * 1.65 * (uStop - uStop * uStop * uStop + 0.5 * uStop * uStop * uStop * uStop);
    float spin = spinConst + spinStop;

    // Position of molten gather base as pipe pulls out from furnace
    vec3 insidePos = vec3(-0.50, 0.66, -1.78);
    vec3 workPos   = vec3(0.08, 0.44, 0.16);
    vec3 gatherBase = mix(insidePos, workPos, emerge);

    // Arc gracefully down onto oak bench (0, 0, 0) during Act II
    vec3 benchPos = vec3(0.0, 0.0, 0.0);
    vec3 arcLift = vec3(0.0, 0.08 * sin(PI * upright), 0.0);
    basePos = mix(gatherBase, benchPos, upright) + arcLift;

    // Axis from gather tip (y=0) toward blowpipe neck (y=H)
    vec3 gatherUp = normalize(vec3(-0.32, 0.14, -0.94));
    vec3 upDir = normalize(mix(gatherUp, vec3(0.0, 1.0, 0.0), upright));

    rotMat = buildVesselRot(upDir, spin);
    invRotMat = transpose(rotMat);

    float H = mix(0.36, 0.64, inflate);
    vec3 neckWorld = basePos + rotMat * vec3(0.0, H, 0.0);
    pipeTip = neckWorld + upDir * (0.015 + 0.75 * pipeRetract);
    pipeCollar = mix(FURNACE_POS + vec3(0.0, 0.04, 0.05), pipeTip + upDir * 1.45, upright);
}

// Local vessel profile radius & wall thickness
void vesselProfile(float y, float theta, vec4 params, out float rOut, out float wallThick, out float yFloor, out float H) {
    float inflate = params.x;
    float flute = params.y;
    H = mix(0.36, 0.64, inflate);
    float u = clamp(y / H, 0.0, 1.0);

    // Molten gather bulb (Act I)
    float rGather = 0.065 + 0.145 * sin(PI * pow(u, 0.78));
    rGather *= mix(1.0, 0.62, qstep(0.75, 1.0, u));

    // Fluted Venetian crystal amphora (Act II-IV)
    float belly = 0.172 + 0.118 * exp(-pow((u - 0.34) / 0.24, 2.0));
    float neck  = -0.055 * exp(-pow((u - 0.76) / 0.15, 2.0));
    float flare = 0.082 * qstep(0.74, 1.0, u);
    float foot  = -0.022 * (1.0 - qstep(0.0, 0.075, u));
    float rVase = belly + neck + flare + foot;

    // 16 convex optical lens flutes with subtle Venetian spiral twist
    float ph = 16.0 * (theta + 0.42 * u);
    float ribShape = 0.66 * cos(ph) - 0.18 * cos(2.0 * ph);
    float ribEnv = qstep(0.05, 0.18, u) * (1.0 - 0.42 * qstep(0.78, 1.0, u));
    rVase += 0.029 * flute * ribEnv * ribShape;

    rOut = mix(rGather, rVase, inflate);

    // Solid heavy crystal base up to yFloor, hollow cavity above
    yFloor = mix(0.345, 0.085, inflate);
    float tVase = 0.036 - 0.016 * qstep(0.22, 0.92, u) + 0.005 * flute * ribEnv * ribShape;
    wallThick = mix(0.14, tVase, inflate);
}

// Watertight C2-smooth SDF of the glass vessel in local coordinates (negative inside solid glass)
float sdVesselLocal(vec3 p, vec4 params) {
    float r = length(p.xz);
    float theta = (r > 1e-4) ? atan(p.z, p.x) : 0.0;

    float H = mix(0.36, 0.64, params.x);
    float yFloor = mix(0.345, 0.085, params.x);

    // 1. Hollow fluted upper shell (clamped to [yFloor, H] for exact rounded top rim)
    float yc = clamp(p.y, yFloor, H);
    float rOutU, wtU, yfDummy, hDummy;
    vesselProfile(yc, theta, params, rOutU, wtU, yfDummy, hDummy);
    float halfT = 0.5 * wtU;
    float rMid = rOutU - halfT;
    float dWall = length(vec2(r - rMid, p.y - yc)) - halfT;

    // 2. Solid base / molten gather body [0, yFloor + 0.015]
    float yb = clamp(p.y, 0.0, yFloor + 0.012);
    float rOutB, wtB;
    vesselProfile(yb, theta, params, rOutB, wtB, yfDummy, hDummy);
    float bev = 0.012;
    float halfH = 0.5 * (yFloor + 0.012);
    vec2 qBase = vec2(r - max(rOutB - bev, 0.005), abs(p.y - halfH) - (halfH - bev));
    float dBase = length(max(qBase, 0.0)) + min(max(qBase.x, qBase.y), 0.0) - bev;

    return smin(dBase, dWall, 0.014);
}

float sdVesselWorld(vec3 pWorld, vec3 basePos, mat3 invRotMat, vec4 params) {
    vec3 pLoc = invRotMat * (pWorld - basePos);
    return sdVesselLocal(pLoc, params);
}

vec3 vesselNormalWorld(vec3 pWorld, vec3 basePos, mat3 invRotMat, vec4 params) {
    const float e = 0.00045;
    vec3 pLoc = invRotMat * (pWorld - basePos);
    vec2 k = vec2(1.0, -1.0);
    vec3 nLoc = normalize(
        k.xyy * sdVesselLocal(pLoc + k.xyy * e, params) +
        k.yyx * sdVesselLocal(pLoc + k.yyx * e, params) +
        k.yxy * sdVesselLocal(pLoc + k.yxy * e, params) +
        k.xxx * sdVesselLocal(pLoc + k.xxx * e, params)
    );
    return normalize(transpose(invRotMat) * nLoc);
}

// Cauchy spectral refractive index for Venetian flint crystal
float glassIOR(float lambdaNm, float cool) {
    float um = lambdaNm * 0.001;
    // High-lead Venetian flint crystal dispersion for vivid spectral caustic fringes
    float nCold = 1.520 + 0.0165 / (um * um);
    float nHot  = 1.495 + 0.0060 / (um * um);
    return mix(nHot, nCold, cool);
}

// Exact unpolarized dielectric Fresnel reflectance (returns 1.0 on TIR)
float fresnelDielectric(float cosI, float eta, out vec3 refrDir, vec3 rd, vec3 nFace) {
    float sin2T = eta * eta * max(0.0, 1.0 - cosI * cosI);
    if (sin2T >= 1.0) {
        refrDir = vec3(0.0);
        return 1.0;
    }
    float cosT = sqrt(1.0 - sin2T);
    refrDir = normalize(eta * rd + (eta * cosI - cosT) * nFace);
    float rs = (eta * cosI - cosT) / (eta * cosI + cosT);
    float rp = (cosI - eta * cosT) / (cosI + eta * cosT);
    return clamp(0.5 * (rs * rs + rp * rp), 0.0, 1.0);
}

// Bounding sphere test for the glass vessel
vec2 intersectSphere(vec3 ro, vec3 rd, vec3 center, float radius) {
    vec3 oc = ro - center;
    float b = dot(oc, rd);
    float c = dot(oc, oc) - radius * radius;
    float h = b * b - c;
    if (h < 0.0) return vec2(-1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
}

// Local vessel bounding sphere center & radius
void getVesselBounds(vec3 basePos, mat3 rotMat, vec4 params, out vec3 center, out float radius) {
    float H = mix(0.36, 0.64, params.x);
    center = basePos + rotMat * vec3(0.0, 0.5 * H, 0.0);
    radius = mix(0.28, 0.45, params.x);
}

// SDF primitives for workshop tools
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
}

float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

// Glassblower's steel jacks resting on the oak bench (y >= 0)
float sdJacks(vec3 p, out int partMat) {
    // Positioned diagonally on right-foreground of oak workbench
    vec3 c = vec3(0.50, 0.018, 0.24);
    float ang = -0.54;
    float cs = cos(ang), sn = sin(ang);
    vec3 q = p - c;
    q.xz = mat2(cs, -sn, sn, cs) * q.xz;

    // Two graceful curved spring blades opening toward -X (pointing near vessel)
    float sgn = (q.z >= 0.0) ? 1.0 : -1.0;
    vec3 qb = vec3(q.x, q.y, abs(q.z));
    // Blade curve from spring hinge at x=+0.26 to tip at x=-0.22
    float xt = clamp((0.26 - qb.x) / 0.48, 0.0, 1.0);
    float zCurve = 0.012 + 0.075 * sin(PI * 0.72 * xt) + 0.015 * xt * xt;
    float bladeRad = mix(0.011, 0.0045, xt);
    // Slightly flat oval cross-section
    vec3 qp = vec3(qb.x, (qb.y - 0.002 * xt) * 1.45, qb.z - zCurve);
    float dBlades = length(vec2(max(abs(qb.x - 0.02) - 0.24, 0.0), length(qp.yz))) - bladeRad;

    // Spring U-loop bridge at x = +0.26..0.33
    float dBridge = abs(length(vec2(qb.x - 0.26, q.z)) - 0.016) - 0.008;
    dBridge = max(dBridge, -q.x + 0.26);
    dBridge = max(dBridge, abs(q.y) - 0.010);

    // Handle grip wrap near x = +0.16..+0.25
    float dGrip = sdCapsule(qb, vec3(0.14, 0.0, 0.028), vec3(0.24, 0.0, 0.018), 0.014);

    partMat = (dGrip < dBlades && dGrip < dBridge) ? 2 : 1; // 1=steel, 2=wrapped twine/brass
    return min(min(dBlades, dBridge), dGrip);
}

// Polished steel marver slab at back-left of oak workbench
float sdMarver(vec3 p) {
    vec3 q = p - vec3(-0.78, 0.014, -0.45);
    float ang = 0.14;
    float cs = cos(ang), sn = sin(ang);
    q.xz = mat2(cs, -sn, sn, cs) * q.xz;
    return sdRoundBox(q, vec3(0.26, 0.014, 0.18), 0.006);
}

// Blowpipe shaft extending from vessel neck toward furnace
float sdBlowpipe(vec3 p, vec3 tip, vec3 collar, float retract) {
    if (retract > 0.995) return 1e5;
    float dPipe = sdCapsule(p, tip, collar, 0.015);
    // Slight thicker collar flange at tip
    vec3 dir = normalize(collar - tip);
    float dCollar = sdCapsule(p, tip, tip + dir * 0.045, 0.021);
    return min(dPipe, dCollar);
}
