import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMotion';

interface EcgWaveCanvasProps {
  /** Mental stability factor: 0.15 = chaotic trauma spikes, 0.95 = calm harmonic sine */
  stability?: number;
  /** Normalized RGB color [0..1, 0..1, 0..1] */
  color?: [number, number, number];
  /** Horizontal wave drift speed */
  speed?: number;
  /** Pause rendering when hidden/unmounted */
  active?: boolean;
  className?: string;
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_texCoord;
void main() {
  v_texCoord = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Adapted verbatim from official Chaos Zero Nightmare shader:
 * `system/program/electrocardiogram.frag` (manifest.ssra read-only extract)
 * with smooth anti-aliased edge glow for crisp web HiDPI rendering.
 */
const FRAGMENT_SHADER_FALLBACK = `
precision highp float;
varying vec2 v_texCoord;
uniform float u_stability;
uniform float u_time;
uniform float u_scroll_pos;
uniform vec3 u_color;

float hash(float p) {
  return fract(sin(p) * 0.5453);
}

float lerpVal(float a, float b, float t) {
  return a + t * (b - a);
}

float gradientNoise(float p) {
  float i = floor(p);
  float f = fract(p);
  float g0 = hash(i) - 0.5;
  float g1 = hash(i + 1.0) - 0.5;
  float d0 = g0 * f;
  float d1 = g1 * (f - 1.0);
  float u = f * f * (3.0 - 2.0 * f);
  return lerpVal(d0, d1, u);
}

float perlinNoise(float p) {
  return gradientNoise(p) * 0.5 + 0.5;
}

float octaveNoise(float p) {
  float total = 0.0;
  float frequency = 1.0;
  float amplitude = 1.0;
  float maxValue = 0.0;
  for (int i = 0; i < 4; i++) {
    total += perlinNoise(p * frequency) * amplitude;
    maxValue += amplitude;
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return total / maxValue;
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
  return lerpVal(d0, d1, u);
}

float periodicOctaveNoise(float p) {
  float total = 0.0;
  float cells = 32.0;
  float amplitude = 1.0;
  float maxValue = 0.0;
  for (int i = 0; i < 4; i++) {
    total += (gradientNoisePeriodic(p, cells) * 0.5 + 0.5) * amplitude;
    maxValue += amplitude;
    amplitude *= 0.5;
    cells *= 2.0;
  }
  return total / maxValue;
}

float stepStability(float edge, float x) {
  return step(edge, u_stability) + step(u_stability, edge) * x;
}

void main() {
  const float pi = 3.141592;
  float input_stability = clamp(u_stability * 0.4 + 0.6, 0.0, 1.0);
  float stability = pow(input_stability, 10.0);
  float x = mix(-5.0 * pi, 5.0 * pi, v_texCoord.x) + u_scroll_pos - 5.0 * pi;

  float y = periodicOctaveNoise(x) * (1.0 - stability) + ((sin(x) + 1.0) * 0.5) * stability;

  float time_octave = (octaveNoise(u_time * 3.5) * 2.0 - 1.0) * 40.0;
  time_octave = stepStability(0.4, time_octave);

  float random_abs = step(0.5, hash(u_time)) * 2.0 - 1.0;
  random_abs = stepStability(0.2, random_abs);

  float h = y - 0.5;
  y = 0.5 + h * (2.6 * time_octave * random_abs * (1.0 - stability) + stability / (2.0 - stability));
  y = clamp(y * 0.62 + 0.19, 0.04, 0.96);

  float dist = abs(v_texCoord.y - y);
  float core = 1.0 - smoothstep(0.012, 0.036, dist);
  float halo = (1.0 - smoothstep(0.015, 0.16, dist)) * 0.42;
  float intensity = core + halo;

  float edgeFade = smoothstep(0.0, 0.18, v_texCoord.x) * smoothstep(1.0, 0.82, v_texCoord.x);
  float alpha = clamp(intensity * edgeFade, 0.0, 1.0);
  gl_FragColor = vec4(u_color * (core * 1.15 + halo * 0.85), alpha);
}
`;

function compileWebGlProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!vs || !fs) return null;

  gl.shaderSource(vs, VERTEX_SHADER);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.shaderSource(fs, FRAGMENT_SHADER_FALLBACK);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/**
 * Live WebGL renderer executing Chaos Zero Nightmare's official Mental Stability
 * Electrocardiogram (`electrocardiogram.frag`) shader with automatic 2D Canvas fallback,
 * visibility pause, mobile-safe DPR cap, and clean GPU resource disposal.
 */
export function EcgWaveCanvas({
  stability = 0.78,
  color = [0.953, 0.451, 0.129],
  speed = 2.6,
  active = true,
  className = '',
}: EcgWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const stabilityRef = useRef(stability);
  const colorRef = useRef(color);
  const speedRef = useRef(speed);

  stabilityRef.current = stability;
  colorRef.current = color;
  speedRef.current = speed;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let disposed = false;
    const startTs = performance.now();

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    });

    if (gl) {
      const program = compileWebGlProgram(gl);
      if (program) {
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );

        const posLoc = gl.getAttribLocation(program, 'a_pos');
        const uStab = gl.getUniformLocation(program, 'u_stability');
        const uTime = gl.getUniformLocation(program, 'u_time');
        const uScroll = gl.getUniformLocation(program, 'u_scroll_pos');
        const uColor = gl.getUniformLocation(program, 'u_color');

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 780 ? 1.5 : 2);
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(1, Math.round(rect.width * dpr));
          const h = Math.max(1, Math.round(rect.height * dpr));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          gl.viewport(0, 0, w, h);
        };

        const renderFrame = (now: number) => {
          rafId = 0;
          if (disposed || document.visibilityState === 'hidden') return;
          resize();

          const t = reducedMotion ? 0 : (now - startTs) * 0.001;
          const [r, g, b] = colorRef.current;

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          gl.uniform1f(uStab, reducedMotion ? 0.94 : stabilityRef.current);
          gl.uniform1f(uTime, t);
          gl.uniform1f(uScroll, t * speedRef.current);
          gl.uniform3f(uColor, r, g, b);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          if (!reducedMotion) {
            rafId = window.requestAnimationFrame(renderFrame);
          }
        };

        const onVisibility = () => {
          if (document.visibilityState === 'visible' && !rafId && !reducedMotion && !disposed) {
            rafId = window.requestAnimationFrame(renderFrame);
          }
        };

        resize();
        renderFrame(performance.now());
        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
          disposed = true;
          if (rafId) window.cancelAnimationFrame(rafId);
          window.removeEventListener('resize', resize);
          document.removeEventListener('visibilitychange', onVisibility);
          if (buffer) gl.deleteBuffer(buffer);
          gl.deleteProgram(program);
        };
      }
    }

    // Automatic lightweight 2D Canvas fallback if WebGL is unavailable
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize2d = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw2d = (now: number) => {
      rafId = 0;
      if (disposed || document.visibilityState === 'hidden') return;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      const t = reducedMotion ? 0 : (now - startTs) * 0.001;
      const stab = reducedMotion ? 0.94 : stabilityRef.current;
      const [r, g, b] = colorRef.current;
      const rgb = `${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}`;

      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.18, `rgba(${rgb}, 0.9)`);
      grad.addColorStop(0.82, `rgba(${rgb}, 0.9)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.beginPath();
      const samples = 96;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = u * w;
        const phase = u * Math.PI * 10 + t * speedRef.current;
        const jitter = (1 - stab) * Math.sin(phase * 3.7 + t * 9) * 0.34;
        const y = h * (0.5 + (Math.sin(phase) * 0.24 + jitter) * (0.45 + (1 - stab) * 0.55));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw2d);
      }
    };

    resize2d();
    draw2d(performance.now());
    window.addEventListener('resize', resize2d, { passive: true });

    // Resume the 2D fallback when the tab becomes visible again (QA-V6-01)
    const onVisibility2d = () => {
      if (document.visibilityState === 'visible' && !rafId && !reducedMotion && !disposed) {
        rafId = window.requestAnimationFrame(draw2d);
      }
    };
    document.addEventListener('visibilitychange', onVisibility2d);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize2d);
      document.removeEventListener('visibilitychange', onVisibility2d);
    };
  }, [active, reducedMotion]);

  return <canvas ref={canvasRef} className={`czn-ecg-canvas ${className}`} aria-hidden="true" />;
}
