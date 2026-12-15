in vec2 vUV;
layout(location = 0) out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform vec2 uRes;
uniform float uTime;
uniform int uFrame;
uniform vec3 uCamPos;
uniform vec3 uCamTarget;
uniform float uFocal;
uniform float uWaterY;
uniform vec3 uSunDir;
uniform float uSunElev;

void main() {
    vec3 rd;
    getCameraRay(vUV, uRes, uCamPos, uCamTarget, uFocal, rd);

    float sceneDepth = texture(uSceneTex, vUV).a;
    float maxDist = min(sceneDepth, 28.0);

    vec3 sunCol, skyFill, horizonCol, zenithCol;
    getAtmosphere(uSunElev, sunCol, skyFill, horizonCol, zenithCol);

    vec2 fc = gl_FragCoord.xy;
    float jitter = fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715))));

    const int STEPS = 20;
    float stepLen = maxDist / float(STEPS);
    float cosTheta = dot(rd, uSunDir);
    float g = 0.66;
    float g2 = g * g;
    float phase = (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.05), 1.5));

    vec3 accum = vec3(0.0);
    float trans = 1.0;

    float mistMood = 0.68 + 0.55 * exp(-0.008 * (uTime - 28.0) * (uTime - 28.0))
                          + 0.30 * smoothstep(32.0, 48.0, uTime) * smoothstep(64.0, 54.0, uTime);

    for (int i = 0; i < STEPS; ++i) {
        float t = (float(i) + jitter) * stepLen;
        vec3 p = uCamPos + rd * t;
        if (p.y < uWaterY - 0.1) continue;

        float hAbove = max(p.y - uWaterY, 0.0);
        float heightFalloff = exp(-hAbove * 1.25);
        float swirl = 0.65 + 0.35 * vnoise3(p * 0.45 + vec3(uTime * 0.03, 0.0, -uTime * 0.02));
        float density = (0.011 + 0.034 * heightFalloff * swirl) * mistMood;

        float sunTrans = 1.0;
        for (int s = 1; s <= 3; ++s) {
            vec3 sp = p + uSunDir * (float(s) * 1.45);
            sunTrans *= exp(-canopyBlocker(sp) * 1.15);
        }

        vec3 sunBeam = sunCol * (phase * 1.45 + 0.06) * sunTrans * smoothstep(-2.5, 4.0, uSunElev);
        vec3 ambMist = mix(skyFill, horizonCol, 0.25) * 0.055;
        vec3 scatter = (sunBeam + ambMist) * density * stepLen;

        accum += trans * scatter;
        trans *= exp(-density * stepLen);
        if (trans < 0.05) break;
    }

    fragColor = vec4(accum, trans);
}
