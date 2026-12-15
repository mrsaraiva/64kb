#version 450 core
in vec2 vUV;
out vec4 fragColor;

uniform sampler2D uTex0;
uniform vec2 uRes;
uniform int uPass; // 0 = extract + H-blur, 1 = V-blur, 2 = H-blur

void main() {
    vec2 px = 1.0 / uRes;
    vec2 dir = (uPass == 1) ? vec2(0.0, px.y * 2.4) : vec2(px.x * 2.4, 0.0);
    const float w[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);

    vec3 acc = vec3(0.0);
    for (int i = -4; i <= 4; i++) {
        vec3 c = texture(uTex0, vUV + dir * float(i)).rgb;
        if (uPass == 0) {
            float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
            float k = smoothstep(1.35, 3.6, lum);
            c *= k * 0.42;
        }
        acc += c * w[abs(i)];
    }
    fragColor = vec4(acc, 1.0);
}
