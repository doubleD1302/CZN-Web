#ifdef GLSL300ES

#ifdef GL_ES
precision mediump float;
#endif

in highp vec2 v_texCoord;

uniform float u_stability;
uniform float u_time;
uniform float u_scroll_pos;
uniform vec3 u_color;

layout (location = 0) out vec4 FragColor;

// Hash function
float hash(float p) {
    return fract(sin(p) * 0.5453);
}

// Interpolation function
float lerp(float a, float b, float t) {
    return a + t * (b - a);
}

// Gradient Noise function for 1D
float gradientNoise(float p) {
    float i = floor(p);
    float f = fract(p);

    // Gradients
    float g0 = hash(i) - 0.5;
    float g1 = hash(i + 1.0) - 0.5;

    // Dot products
    float d0 = g0 * f;
    float d1 = g1 * (f - 1.0);

    // Smooth interpolation
    float u = f * f * (3.0 - 2.0 * f); // Smoothing function
    return lerp(d0, d1, u);
}

// 1D Perlin Noise
float perlinNoise(float p) {
    return gradientNoise(p) * 0.5 + 0.5; // Normalize to [0, 1]
}

float octaveNoise(float p, int octaves, float persistence) {
    float total = 0.0;
    float frequency = 1.0;
    float amplitude = 1.0;
    float maxValue = 0.0; // For normalization

    for (int i = 0; i < octaves; i++) {
        total += perlinNoise(p * frequency) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        frequency *= 2.0;
    }

    return total / maxValue; // Normalize to [0, 1]
}

float gradientNoisePeriodic(float p, float cells) {
    const float pi = 3.141592;
    const float period = 10.0 * pi;
    float q = p * (cells / period);
    float i = floor(q);
    float f = fract(q);

    float i0 = mod(i, cells);
    float i1 = mod(i + 1.0, cells);
    float g0 = hash(i0) - 0.5;
    float g1 = hash(i1) - 0.5;

    float d0 = g0 * f;
    float d1 = g1 * (f - 1.0);
    float u = f * f * (3.0 - 2.0 * f);
    return lerp(d0, d1, u);
}

float periodicPerlinNoise(float p, float cells) {
    return gradientNoisePeriodic(p, cells) * 0.5 + 0.5;
}

float periodicOctaveNoise(float p, int octaves, float persistence) {
    float total = 0.0;
    float cells = 32.0;
    float amplitude = 1.0;
    float maxValue = 0.0;

    for (int i = 0; i < octaves; i++) {
        total += periodicPerlinNoise(p, cells) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        cells *= 2.0;
    }

    return total / maxValue;
}

// return x if x < edge, else return 1.0
float stepStability(float edge, float x){
    return step(edge, u_stability) + step(u_stability, edge) * x;
}

//혼란
void main() {
    float _height = 100.0;
    float _pow = 10.0;
    float _input_stability = u_stability;
    const float pi = 3.141592;
    float _left_add_pos = u_scroll_pos;

    float input_stability = _input_stability * 0.4 + 0.6;

    float stab_x = min(input_stability, 1.0);
    stab_x = max(stab_x, 0.0);

    //x^n = pow(x, n);
    float stability = pow(stab_x, _pow);
    float mod_time = u_time;

    // X 좌표를 -5pi에서 5pi 사이로 매핑
    float x = mix(-5.0 * pi, 5.0 * pi, v_texCoord.x) + _left_add_pos - 5.0 * pi;

    //[0, 1] 범위에서의 y 좌표 계산
    float y = periodicOctaveNoise(x, 4, 0.5) * (1.0 - stability) + ((sin(x) + 1.0) * 0.5) * stability; //[0, 1]

    float time_octave = octaveNoise(mod_time * 3.5, 4, 0.5) * 2.0 - 1.0; //[-1, 1]
    time_octave = time_octave * _height * 0.4;
    time_octave = stepStability(0.4, time_octave);

    float random_abs = step(0.5, hash(mod_time)) * 2.0 - 1.0; //-1 or 1
    random_abs = stepStability(0.2, random_abs);

    float height = y - 0.5; // [-0.5, 0.5]
    y = 0.5 + height * (3.0 * time_octave * random_abs * (1.0 - stability) + stability / (2.0 - stability));
    y = y * 0.6 + 0.2;

    float _thickness = 0.02;
    float color_scale = step(1.0, _thickness - abs(v_texCoord.y - y) + 1.0);//0 or 1
    color_scale = smoothstep(0.0, 1.0, color_scale);

    float fade_pct = 0.2;

    //좌
    color_scale = step(v_texCoord.x, fade_pct) * v_texCoord.x * (1.0 / fade_pct) * color_scale + color_scale * step(fade_pct, v_texCoord.x);
    //우
    color_scale = step(1.0 - fade_pct, v_texCoord.x) * (1.0 - v_texCoord.x) * (1.0 / fade_pct) * color_scale + color_scale * step(v_texCoord.x, 1.0 - fade_pct);

    //ui 작업 후에 밑에로 변경 해야함
    FragColor = vec4(u_color * color_scale, 1.0 * color_scale);
}

#else

#ifdef GL_ES
precision highp float;
#endif

varying vec2 v_texCoord;
uniform float u_stability;
uniform float u_time;
uniform float u_scroll_pos;
uniform vec3 u_color;

// Hash function
float hash(float p) {
    return fract(sin(p) * 0.5453);
}

// Interpolation function
float lerp(float a, float b, float t) {
    return a + t * (b - a);
}

// Gradient Noise function for 1D
float gradientNoise(float p) {
    float i = floor(p);
    float f = fract(p);

    // Gradients
    float g0 = hash(i) - 0.5;
    float g1 = hash(i + 1.0) - 0.5;

    // Dot products
    float d0 = g0 * f;
    float d1 = g1 * (f - 1.0);

    // Smooth interpolation
    float u = f * f * (3.0 - 2.0 * f); // Smoothing function
    return lerp(d0, d1, u);
}

// 1D Perlin Noise
float perlinNoise(float p) {
    return gradientNoise(p) * 0.5 + 0.5; // Normalize to [0, 1]
}

float octaveNoise(float p, int octaves, float persistence) {
    float total = 0.0;
    float frequency = 1.0;
    float amplitude = 1.0;
    float maxValue = 0.0; // For normalization

    for (int i = 0; i < octaves; i++) {
        total += perlinNoise(p * frequency) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        frequency *= 2.0;
    }

    return total / maxValue; // Normalize to [0, 1]
}

float gradientNoisePeriodic(float p, float cells) {
    const float pi = 3.141592;
    const float period = 10.0 * pi;
    float q = p * (cells / period);
    float i = floor(q);
    float f = fract(q);

    float i0 = mod(i, cells);
    float i1 = mod(i + 1.0, cells);
    float g0 = hash(i0) - 0.5;
    float g1 = hash(i1) - 0.5;

    float d0 = g0 * f;
    float d1 = g1 * (f - 1.0);
    float u = f * f * (3.0 - 2.0 * f);
    return lerp(d0, d1, u);
}

float periodicPerlinNoise(float p, float cells) {
    return gradientNoisePeriodic(p, cells) * 0.5 + 0.5;
}

float periodicOctaveNoise(float p, int octaves, float persistence) {
    float total = 0.0;
    float cells = 32.0;
    float amplitude = 1.0;
    float maxValue = 0.0;

    for (int i = 0; i < octaves; i++) {
        total += periodicPerlinNoise(p, cells) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        cells *= 2.0;
    }

    return total / maxValue;
}

// return x if x < edge, else return 1.0
float stepStability(float edge, float x){
    return step(edge, u_stability) + step(u_stability, edge) * x;
}

//혼란
void main() {
    float _height = 100.0;
    float _pow = 10.0;
    float _input_stability = u_stability;
    const float pi = 3.141592;
    float _left_add_pos = u_scroll_pos;

    float input_stability = _input_stability * 0.4 + 0.6;

    float stab_x = min(input_stability, 1.0);
    stab_x = max(stab_x, 0.0);

    //x^n = pow(x, n);
    float stability = pow(stab_x, _pow);
    float mod_time = u_time;

    // X 좌표를 -5pi에서 5pi 사이로 매핑
    float x = mix(-5.0 * pi, 5.0 * pi, v_texCoord.x) + _left_add_pos - 5.0 * pi;

    //[0, 1] 범위에서의 y 좌표 계산
    float y = periodicOctaveNoise(x, 4, 0.5) * (1.0 - stability) + ((sin(x) + 1.0) * 0.5) * stability; //[0, 1]

    float time_octave = octaveNoise(mod_time * 3.5, 4, 0.5) * 2.0 - 1.0; //[-1, 1]
    time_octave = time_octave * _height * 0.4;
    time_octave = stepStability(0.4, time_octave);

    float random_abs = step(0.5, hash(mod_time)) * 2.0 - 1.0; //-1 or 1
    random_abs = stepStability(0.2, random_abs);

    float height = y - 0.5; // [-0.5, 0.5]
    y = 0.5 + height * (3.0 * time_octave * random_abs * (1.0 - stability) + stability / (2.0 - stability));
    y = y * 0.6 + 0.2;

    float _thickness = 0.02;
    float color_scale = step(1.0, _thickness - abs(v_texCoord.y - y) + 1.0);//0 or 1
    color_scale = smoothstep(0.0, 1.0, color_scale);

    float fade_pct = 0.2;

    //좌
    color_scale = step(v_texCoord.x, fade_pct) * v_texCoord.x * (1.0 / fade_pct) * color_scale + color_scale * step(fade_pct, v_texCoord.x);
    //우
    color_scale = step(1.0 - fade_pct, v_texCoord.x) * (1.0 - v_texCoord.x) * (1.0 / fade_pct) * color_scale + color_scale * step(v_texCoord.x, 1.0 - fade_pct);

    //ui 작업 후에 밑에로 변경 해야함
    gl_FragColor = vec4(u_color * color_scale, 1.0 * color_scale);
}

#endif
