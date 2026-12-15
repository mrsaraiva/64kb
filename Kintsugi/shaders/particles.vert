#version 450 core
layout(location = 0) out vec2 vQuad;
layout(location = 1) out float vDepth;
layout(location = 2) out vec3 vCol;
layout(location = 3) out float vKind; /* <0.5 = ceramic dust/chip, >=0.5 = gold ember */
layout(location = 4) out float vAlpha;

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

vec3 hash31(float p) {
    vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xxy + p3.yzz) * p3.zyx);
}

void main() {
    vec2 corner = vec2((gl_VertexID & 1) * 2 - 1, ((gl_VertexID >> 1) & 1) * 2 - 1);
    vQuad = corner;

    float id = float(gl_InstanceID);
    vec3 r = hash31(id + 13.7);
    vec3 r2 = hash31(id * 1.37 + 91.3);

    float amt = uFX.z;
    if (amt < 0.01) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vDepth = 0.0;
        vCol = vec3(0.0);
        vKind = 0.0;
        vAlpha = 0.0;
        return;
    }

    float t = uTime.x;
    float expAmt = uTime.z;
    float goldAmt = uTime.w;

    /* Origin on bowl rim/wall */
    float ang = r.x * 6.2831853;
    float h = 0.15 + 0.72 * r.y;
    float rad0 = mix(0.45, 0.78, sin(h * 1.8));
    vec3 p0 = vec3(rad0 * cos(ang), h, rad0 * sin(ang));

    /* Radial slow-motion drift outward in Act II, swirling inward in Act III */
    vec3 outDir = normalize(vec3(cos(ang), 0.35 + 1.1 * r.z, sin(ang)) + 0.35 * (r2 - 0.5));
    float speed = 0.45 + 1.55 * r2.x;
    /* Reassemble swirl pull after t=36 */
    float reasm = smoothstep(37.5, 55.0, t + (r.y - 0.5) * 4.0);
    float drift = expAmt * (1.0 - reasm * 0.92);
    float swirlAng = reasm * 1.4 * (0.5 + r2.y);
    vec3 pos = p0 + outDir * (speed * drift);
    float cs = cos(swirlAng), sn = sin(swirlAng);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
    pos.y += 0.04 * sin(t * 0.9 + id * 0.7) * amt;

    /* Project into camera space */
    vec3 rel = pos - uCamPos.xyz;
    float zCam = dot(rel, uCamFwd.xyz);
    if (zCam < 0.15) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vDepth = 0.0;
        vCol = vec3(0.0);
        vKind = 0.0;
        vAlpha = 0.0;
        return;
    }

    float xCam = dot(rel, uCamRight.xyz);
    float yCam = dot(rel, uCamUp.xyz);

    float isGold = step(0.62, r2.z) * smoothstep(35.0, 40.0, t) + smoothstep(38.0, 48.0, t) * 0.65;
    isGold = clamp(isGold, 0.0, 1.0);
    vKind = isGold;

    /* World size -> NDC size (delicate fine dust motes & crisp embers) */
    float pSize = mix(0.0022, 0.0068, r2.y * r2.y) * (1.0 + 0.20 * isGold);
    /* Subtle DoF bokeh enlargement when far from focal distance */
    float focusDist = length(uCamPos.xyz - vec3(0.0, 0.45, 0.0));
    float coc = clamp(abs(zCam - focusDist) * 0.28, 0.0, 1.1);
    pSize *= (1.0 + coc * 1.4);

    float tanHalf = uCamPos.w;
    float aspect = uCamFwd.w;
    vec2 ndcCenter = vec2(xCam / (zCam * tanHalf * aspect), yCam / (zCam * tanHalf));
    vec2 ndcSize = vec2(pSize / (zCam * tanHalf * aspect), pSize / (zCam * tanHalf));

    gl_Position = vec4(ndcCenter + corner * ndcSize, 0.0, 1.0);
    vDepth = length(rel);

    float twinkle = 0.60 + 0.40 * sin(t * 2.5 + id * 3.1);
    vec3 dustCol = mix(vec3(0.55, 0.48, 0.38), vec3(0.85, 0.78, 0.68), r.z) * (0.45 + 0.55 * twinkle);
    vec3 emberCol = vec3(1.35, 0.58, 0.10) * (0.55 + 0.45 * twinkle) * (0.25 + 0.55 * goldAmt);
    float fadeCoc = 1.0 / (1.0 + coc * coc * 2.5);
    if (r2.x < 0.35) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vDepth = 0.0;
        vCol = vec3(0.0);
        vAlpha = 0.0;
        return;
    }
    vCol = mix(dustCol, emberCol, isGold);
    vAlpha = clamp(amt * fadeCoc, 0.0, 1.0);
}
