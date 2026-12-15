#version 450 core
layout(location = 0) in vec2 vUV;
layout(location = 0) out vec4 oColor;

layout(binding = 0) uniform sampler2D uHdrTex;
layout(binding = 1) uniform sampler2D uBloomTex;
layout(binding = 2) uniform sampler2D uDepthTex;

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

vec3 acesFilmic(vec3 x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float sdSeg2(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
}

/* Exact 2D circular arc SDF symmetric around angle rotFromY with half-span alpha */
float sdArcRot(vec2 p, float rotFromY, float alpha, float r) {
    float c = cos(rotFromY), s = sin(rotFromY);
    p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    p.x = abs(p.x);
    vec2 sc = vec2(sin(alpha), cos(alpha));
    return (sc.y * p.x > sc.x * p.y) ? length(p - sc * r) : abs(length(p) - r);
}

/* Vector SDF glyphs for "K I N T S U G I" */
float sdGlyph(vec2 p, int idx) {
    float d = 1e5;
    if (idx == 0) { /* K */
        d = min(d, sdSeg2(p, vec2(-0.30, -0.50), vec2(-0.30, 0.50)));
        d = min(d, sdSeg2(p, vec2( 0.30,  0.50), vec2(-0.28, -0.02)));
        d = min(d, sdSeg2(p, vec2(-0.08,  0.14), vec2( 0.32, -0.50)));
    } else if (idx == 1 || idx == 7) { /* I */
        d = sdSeg2(p, vec2(0.0, -0.50), vec2(0.0, 0.50));
    } else if (idx == 2) { /* N */
        d = min(d, sdSeg2(p, vec2(-0.32, -0.50), vec2(-0.32, 0.50)));
        d = min(d, sdSeg2(p, vec2(-0.32,  0.50), vec2( 0.32, -0.50)));
        d = min(d, sdSeg2(p, vec2( 0.32, -0.50), vec2( 0.32, 0.50)));
    } else if (idx == 3) { /* T */
        d = min(d, sdSeg2(p, vec2(-0.36, 0.50), vec2(0.36, 0.50)));
        d = min(d, sdSeg2(p, vec2( 0.00, 0.50), vec2(0.00, -0.50)));
    } else if (idx == 4) { /* S */
        float dUp = sdArcRot(p - vec2(0.0, 0.25), 1.01, 2.13, 0.25);
        float dLo = sdArcRot(-p - vec2(0.0, 0.25), 1.01, 2.13, 0.25);
        d = min(dUp, dLo);
    } else if (idx == 5) { /* U */
        d = min(d, sdSeg2(p, vec2(-0.32, 0.50), vec2(-0.32, -0.18)));
        d = min(d, sdSeg2(p, vec2( 0.32, 0.50), vec2( 0.32, -0.18)));
        d = min(d, sdArcRot(p - vec2(0.0, -0.18), 3.14159265, 1.5707963, 0.32));
    } else if (idx == 6) { /* G */
        vec2 pg = vec2(p.x, p.y * 0.86);
        d = min(d, sdArcRot(pg, 1.5707963, 2.45, 0.42));
        float tipX = 0.42 * cos(0.69);
        float tipY = -0.42 * sin(0.69) / 0.86;
        d = min(d, sdSeg2(p, vec2(tipX, tipY), vec2(tipX, -0.04)));
        d = min(d, sdSeg2(p, vec2(0.04, -0.04), vec2(tipX, -0.04)));
    }
    return d;
}

float titleMask(vec2 uv, float aspect) {
    vec2 p = (uv - vec2(0.5, 0.074)) * vec2(aspect, 1.0);
    float scale = 0.023;
    vec2 tp = p / scale;
    float d = 1e5;
    const float xPos[8] = float[8](-4.35, -3.35, -2.25, -1.00, 0.22, 1.45, 2.75, 3.92);
    for (int i = 0; i < 8; i++) {
        d = min(d, sdGlyph(tp - vec2(xPos[i], 0.0), i));
    }
    float textA = smoothstep(0.095, 0.035, d);
    float rule = sdSeg2(tp, vec2(-4.80, -0.92), vec2(4.25, -0.92));
    float ruleA = smoothstep(0.035, 0.012, rule) * 0.72;
    return max(textA, ruleA);
}

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

void main() {
    float fade = uCamRight.w;
    if (fade <= 0.0001) {
        oColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec3 hdr = texture(uHdrTex, vUV).rgb;
    vec3 bloom = texture(uBloomTex, vUV).rgb;
    float dist = texture(uDepthTex, vUV).r;

    float focal = length(uCamPos.xyz - vec3(0.0, 0.45, 0.0));
    float dof = clamp((abs(dist - focal) - 0.85) * 0.26, 0.0, 1.0);
    if (dof > 0.02) {
        vec2 texel = 1.0 / vec2(textureSize(uHdrTex, 0)) * (1.8 * dof);
        vec3 blur = vec3(0.0);
        for (int k = 0; k < 8; k++) {
            float ang = float(k) * 0.78539816;
            blur += texture(uHdrTex, vUV + texel * vec2(cos(ang), sin(ang))).rgb;
        }
        hdr = mix(hdr, blur * 0.125, dof * 0.48);
    }

    vec3 col = hdr + bloom * 0.42;

    vec2 vig = vUV - 0.5;
    col *= 1.0 - 0.34 * dot(vig, vig);

    col = acesFilmic(col * 1.18);
    col = pow(col, vec3(1.0 / 2.2));

    float titleA = uCamUp.w;
    if (titleA > 0.001) {
        float m = titleMask(vUV, uCamFwd.w) * titleA;
        vec3 titleCol = vec3(0.95, 0.84, 0.60);
        col = mix(col, titleCol, m * 0.92);
    }

    float grain = (hash12(gl_FragCoord.xy + fract(uTime.y * 0.13) * 100.0) - 0.5) * 0.010;
    col = clamp((col + grain) * fade, 0.0, 1.0);
    oColor = vec4(col, 1.0);
}
