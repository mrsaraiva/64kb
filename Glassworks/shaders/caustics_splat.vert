#version 450 core
#include "common.glsl"

layout(binding = 0) uniform sampler2DArray uPhotonGrid;

layout(location = 0) out vec3 vColor;

uniform float uTime;

const vec2 CAUSTIC_MIN  = vec2(-1.45, -0.85);
const vec2 CAUSTIC_SIZE = vec2(2.30, 2.30);

const vec3 SPEC_RGB[6] = vec3[6](
    vec3(0.160, 0.005, 0.560),
    vec3(0.005, 0.160, 0.415),
    vec3(0.010, 0.420, 0.025),
    vec3(0.210, 0.340, 0.000),
    vec3(0.365, 0.075, 0.000),
    vec3(0.250, 0.000, 0.000)
);

void main() {
    int k = gl_InstanceID;
    int triId = gl_VertexID / 3;
    int corner = gl_VertexID % 3;
    int quadId = triId >> 1;
    int triHalf = triId & 1;

    int qx = quadId % 255;
    int qy = quadId / 255;

    ivec2 c0, c1, c2;
    if (triHalf == 0) {
        c0 = ivec2(qx, qy);
        c1 = ivec2(qx + 1, qy);
        c2 = ivec2(qx + 1, qy + 1);
    } else {
        c0 = ivec2(qx, qy);
        c1 = ivec2(qx + 1, qy + 1);
        c2 = ivec2(qx, qy + 1);
    }

    vec4 d0 = texelFetch(uPhotonGrid, ivec3(c0, k), 0);
    vec4 d1 = texelFetch(uPhotonGrid, ivec3(c1, k), 0);
    vec4 d2 = texelFetch(uPhotonGrid, ivec3(c2, k), 0);

    // Reject incomplete or fold-discontinuous triangles (e.g., rim vs cavity silhouette jump)
    if (d0.w < 0.5 || d1.w < 0.5 || d2.w < 0.5 ||
        abs(d0.w - d1.w) > 0.5 || abs(d0.w - d2.w) > 0.5) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vColor = vec3(0.0);
        return;
    }

    vec2 p0 = d0.xy, p1 = d1.xy, p2 = d2.xy;
    float e01 = length(p1 - p0);
    float e12 = length(p2 - p1);
    float e20 = length(p0 - p2);
    float maxE = max(e01, max(e12, e20));
    if (maxE > 0.14) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vColor = vec3(0.0);
        return;
    }

    // Compute exact light patch area on 255x255 grid (half of quad cell)
    vec3 basePos;
    mat3 rotMat, invRotMat;
    vec4 params;
    vec3 pipeTip, pipeCollar;
    getVesselState(uTime, basePos, rotMat, invRotMat, params, pipeTip, pipeCollar);
    vec3 center;
    float radius;
    getVesselBounds(basePos, rotMat, params, center, radius);
    float cellStep = (2.0 * radius * 1.04) / 255.0;
    float areaLight = 0.5 * cellStep * cellStep;

    float areaBench = abs((p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x)) * 0.5;

    // Anti-dropout dilation: keep thin singular cusp triangles at least ~1 texel thick while conserving energy
    float minTexelWorld = CAUSTIC_SIZE.x / 1024.0;
    float minArea = minTexelWorld * minTexelWorld * 0.65;

    vec2 centroidXZ = (p0 + p1 + p2) / 3.0;
    vec2 posXZ = (corner == 0) ? p0 : ((corner == 1) ? p1 : p2);
    float avgTrans = (d0.z + d1.z + d2.z) / 3.0;

    float effArea = max(areaBench, minArea);
    if (areaBench < minArea) {
        vec2 dir = posXZ - centroidXZ;
        float dl = length(dir);
        float scale = sqrt(minArea / max(areaBench, 1e-8));
        scale = min(scale, 6.0);
        if (dl > 1e-6) posXZ = centroidXZ + dir * scale;
    }

    // Physical Jacobian light concentration: areaLight / effArea
    float concentration = clamp(areaLight / effArea, 0.0, 14.0);
    vColor = SPEC_RGB[k] * (concentration * avgTrans * 1.35);

    vec2 uv = (posXZ - CAUSTIC_MIN) / CAUSTIC_SIZE;
    gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
