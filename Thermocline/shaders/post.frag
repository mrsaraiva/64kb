#version 450 core
in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_scene;
uniform vec2 u_res;
uniform float u_time;
uniform int u_flip;

float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

float sdRoundRectStroke(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    return abs(d);
}

float glyphSDF(int id, vec2 p) {
    float d = 1e5;
    if (id == 0) { /* T */
        d = min(sdSeg(p, vec2(-0.34, 0.48), vec2(0.34, 0.48)),
                sdSeg(p, vec2(0.0, 0.48), vec2(0.0, -0.48)));
    } else if (id == 1) { /* H */
        d = min(sdSeg(p, vec2(-0.30, -0.48), vec2(-0.30, 0.48)),
                sdSeg(p, vec2(0.30, -0.48), vec2(0.30, 0.48)));
        d = min(d, sdSeg(p, vec2(-0.30, 0.02), vec2(0.30, 0.02)));
    } else if (id == 2) { /* E */
        d = min(sdSeg(p, vec2(-0.28, -0.48), vec2(-0.28, 0.48)),
                sdSeg(p, vec2(-0.28, 0.48), vec2(0.28, 0.48)));
        d = min(d, sdSeg(p, vec2(-0.28, 0.02), vec2(0.18, 0.02)));
        d = min(d, sdSeg(p, vec2(-0.28, -0.48), vec2(0.28, -0.48)));
    } else if (id == 3) { /* R */
        d = sdSeg(p, vec2(-0.28, -0.48), vec2(-0.28, 0.48));
        d = min(d, sdSeg(p, vec2(-0.28, 0.48), vec2(0.06, 0.48)));
        d = min(d, sdSeg(p, vec2(-0.28, 0.03), vec2(0.06, 0.03)));
        vec2 rc = vec2(p.x - 0.06, p.y - 0.255);
        float caR = clamp(atan(rc.x, rc.y), 0.0, 3.1415926);
        d = min(d, length(rc - 0.225 * vec2(sin(caR), cos(caR))));
        d = min(d, sdSeg(p, vec2(0.04, 0.03), vec2(0.31, -0.48)));
    } else if (id == 4) { /* M */
        d = min(sdSeg(p, vec2(-0.36, -0.48), vec2(-0.36, 0.48)),
                sdSeg(p, vec2(-0.36, 0.48), vec2(0.0, -0.06)));
        d = min(d, sdSeg(p, vec2(0.0, -0.06), vec2(0.36, 0.48)));
        d = min(d, sdSeg(p, vec2(0.36, 0.48), vec2(0.36, -0.48)));
    } else if (id == 5) { /* O */
        d = sdRoundRectStroke(p, vec2(0.32, 0.48), 0.30);
    } else if (id == 6) { /* C */
        d = sdSeg(p, vec2(-0.30, -0.18), vec2(-0.30, 0.18));
        vec2 tc = vec2(p.x, p.y - 0.18);
        float caTop = clamp(atan(tc.x, tc.y), -1.5707963, 1.05);
        d = min(d, length(tc - 0.30 * vec2(sin(caTop), cos(caTop))));
        vec2 bc = vec2(p.x, -p.y - 0.18);
        float caBot = clamp(atan(bc.x, bc.y), -1.5707963, 1.05);
        d = min(d, length(bc - 0.30 * vec2(sin(caBot), cos(caBot))));
    } else if (id == 7) { /* L */
        d = min(sdSeg(p, vec2(-0.26, -0.48), vec2(-0.26, 0.48)),
                sdSeg(p, vec2(-0.26, -0.48), vec2(0.28, -0.48)));
    } else if (id == 8) { /* I */
        d = sdSeg(p, vec2(0.0, -0.48), vec2(0.0, 0.48));
    } else if (id == 9) { /* N */
        d = min(sdSeg(p, vec2(-0.30, -0.48), vec2(-0.30, 0.48)),
                sdSeg(p, vec2(-0.30, 0.48), vec2(0.30, -0.48)));
        d = min(d, sdSeg(p, vec2(0.30, -0.48), vec2(0.30, 0.48)));
    }
    return d;
}

float titleSDF(vec2 uv, float aspect) {
    /* Map screen UV into centered aspect-correct title coordinates */
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.78);
    float scale = 0.036;
    p /= scale;

    int glyphs[11] = int[](0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 2); /* THERMOCLINE */
    float spacing = 1.32;
    float totalW = 10.0 * spacing;
    float dMin = 1e5;
    for (int i = 0; i < 11; i++) {
        float cx = -0.5 * totalW + float(i) * spacing;
        vec2 gp = p - vec2(cx, 0.0);
        if (abs(gp.x) < 0.85 && abs(gp.y) < 0.85) {
            dMin = min(dMin, glyphSDF(glyphs[i], gp));
        }
    }
    /* Crisp stroke half-width 0.062 in glyph units */
    return (dMin - 0.062) * scale;
}

vec3 acesTone(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
    vec2 uv = (u_flip != 0) ? vec2(v_uv.x, 1.0 - v_uv.y) : v_uv;
    vec2 texel = 1.0 / u_res;
    vec3 col = texture(u_scene, uv).rgb;

    /* 12-tap precomputed golden-spiral multi-ring bloom (zero trig ops, half bandwidth) */
    vec3 bloom = vec3(0.0);
    vec3 taps[12] = vec3[](
        vec3( 1.529,  0.000, 0.887), vec3(-1.812,  1.660, 0.741), vec3( 0.280, -3.196, 0.654),
        vec3( 2.361,  3.080, 0.591), vec3(-4.435, -0.784, 0.543), vec3( 4.296, -2.733, 0.505),
        vec3(-1.468,  5.459, 0.472), vec3(-2.854, -5.496, 0.445), vec3( 6.307,  2.303, 0.422),
        vec3(-6.674,  2.755, 0.401), vec3( 3.269, -6.985, 0.383), vec3( 2.452,  7.818, 0.367)
    );
    for (int i = 0; i < 12; i++) {
        vec3 s = texture(u_scene, clamp(uv + taps[i].xy * texel, vec2(0.001), vec2(0.999))).rgb;
        float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
        vec3 bright = max(s - vec3(0.75), vec3(0.0)) / (1.0 + lum * 0.30);
        bloom += bright * taps[i].z;
    }
    col += (bloom / 6.411) * 0.45;

    /* Exposure + ACES filmic tone map + subtle cinematic vignette */
    // Smooth exposure pull into the storm, independent of playback history.
    col *= 1.08 + .23*smoothstep(18.,27.,u_time)*(1.-smoothstep(29.,38.,u_time));
    vec3 mapped = acesTone(col);
    vec2 vq = uv * 2.0 - 1.0;
    float vig = 1.0 - 0.16 * dot(vq, vq);
    mapped *= clamp(vig, 0.72, 1.0);

    /* sRGB gamma */
    mapped = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));

    /* Act IV understated "THERMOCLINE" title plate (59.5s .. 70.5s) */
    float titleAlpha = smoothstep(59.4, 61.2, u_time) * (1.0 - smoothstep(69.2, 70.6, u_time));
    if (titleAlpha > 0.001) {
        float aspect = u_res.x / u_res.y;
        float td = titleSDF(uv, aspect);
        float aa = 1.15 / u_res.y;
        float letterMask = 1.0 - smoothstep(-aa, aa, td);
        float glow = exp(-max(td, 0.0) * 140.0) * 0.22;
        /* Subtle whisper-thin horizontal rule below title */
        vec2 rp = vec2((uv.x - 0.5) * aspect, uv.y - 0.744);
        float ruleLine = (1.0 - smoothstep(0.0, 0.0014, abs(rp.y)))
                       * (1.0 - smoothstep(0.16, 0.24, abs(rp.x))) * 0.45;
        vec3 titleCol = vec3(0.92, 0.94, 0.98);
        mapped = mix(mapped, titleCol, clamp((letterMask + ruleLine) * titleAlpha * 0.92, 0.0, 1.0));
        mapped += vec3(0.55, 0.70, 0.95) * glow * titleAlpha;
    }

    /* Master fade in/out: strictly 0.0 at frame 0 (t=0) and frame 4319 (t=71.9833) */
    float fadeIn = smoothstep(0.017, 1.5, u_time);
    float fadeOut = 1.0 - smoothstep(70.3, 71.97, u_time);
    float masterFade = fadeIn * fadeOut;

    /* TPDF micro-dither scaled by masterFade so black frames are pure (0,0,0,255) */
    float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * (1.5 / 255.0);
    mapped = clamp(mapped * masterFade + dither * step(0.0001, masterFade), 0.0, 1.0);
    fragColor = vec4(mapped, 1.0);
}
