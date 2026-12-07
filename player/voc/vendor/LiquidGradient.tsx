import { useLayoutEffect, useMemo, useRef } from 'react';
import { GLOSS_FRAGMENT_SHADER } from './glossShader';
import { MESH_FRAGMENT_SHADER } from './meshShader';
import styles from './LiquidGradient.module.css';

export type LiquidGradientMode = 'gloss' | 'mesh';

type LiquidGradientProps = {
  mode: LiquidGradientMode;
  colors: readonly string[];
  speed: number;
  amplitude: number;
  scale: number;
  seed?: number;
  grainIntensity: number;
  grainContrast: number;
};

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

function colorComponents(hex: string) {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
}

export function LiquidGradient({ mode, colors, speed, amplitude, scale, seed = 0, grainIntensity, grainContrast }: LiquidGradientProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useMemo(() => new Float32Array(colors.flatMap(colorComponents)), [colors]);
  const latest = useRef({ palette, speed, amplitude, scale, seed, grainIntensity, grainContrast });
  latest.current = { palette, speed, amplitude, scale, seed, grainIntensity, grainContrast };
  const phase = useRef(0);
  const updateRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    const shaders: WebGLShader[] = [];
    let draw: (() => void) | null = null;
    let frame: number | null = null;
    let previousTime: number | null = null;
    let pixelRatio = 1;

    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      previousTime = null;
    };
    const release = () => {
      stop();
      draw = null;
      gl.useProgram(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
      shaders.length = 0;
      buffer = null;
      program = null;
    };
    const canAnimate = () => draw !== null && !reducedMotion.matches && !document.hidden && latest.current.speed !== 0;
    const tick = (time: number) => {
      frame = null;
      if (!canAnimate()) {
        previousTime = null;
        return;
      }
      if (previousTime !== null) {
        // Integrate the rate: changing speed preserves the current visual phase.
        phase.current += (time - previousTime) / 1000 * latest.current.speed;
      }
      previousTime = time;
      draw?.();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      draw?.();
      if (canAnimate()) {
        if (frame === null) frame = requestAnimationFrame(tick);
      } else {
        stop();
      }
    };
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Unable to create a WebGL shader.');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || 'Unable to compile a WebGL shader.');
      }
      return shader;
    };
    const initialize = () => {
      try {
        const vertex = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fragment = compile(gl.FRAGMENT_SHADER, mode === 'gloss' ? GLOSS_FRAGMENT_SHADER : MESH_FRAGMENT_SHADER);
        program = gl.createProgram();
        if (!program) throw new Error('Unable to create a WebGL program.');
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || 'Unable to link a WebGL program.');
        }
        gl.useProgram(program);
        buffer = gl.createBuffer();
        if (!buffer) throw new Error('Unable to create a WebGL buffer.');
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'aPosition');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        const uniforms = {
          resolution: gl.getUniformLocation(program, 'uResolution'),
          time: gl.getUniformLocation(program, 'uTime'),
          pixelRatio: gl.getUniformLocation(program, 'uPixelRatio'),
          colors: gl.getUniformLocation(program, 'uColors[0]'),
          amplitude: gl.getUniformLocation(program, 'uAmplitude'),
          distortion: gl.getUniformLocation(program, 'uDistortion'),
          swirl: gl.getUniformLocation(program, 'uSwirl'),
          patternZoom: gl.getUniformLocation(program, 'uPatternZoom'),
          contrast: gl.getUniformLocation(program, 'uContrast'),
          grainTime: gl.getUniformLocation(program, 'uGrainTime'),
          grainMode: gl.getUniformLocation(program, 'uGrainMode'),
          grainIntensity: gl.getUniformLocation(program, 'uGrainIntensity'),
          grainSize: gl.getUniformLocation(program, 'uGrainSize'),
          grainContrast: gl.getUniformLocation(program, 'uGrainContrast'),
          grainDistribution: gl.getUniformLocation(program, 'uGrainDistribution'),
          grainSeed: gl.getUniformLocation(program, 'uGrainSeed'),
          grainColor: gl.getUniformLocation(program, 'uGrainColor'),
        };
        // Grain geometry and sampling stay fixed across presets: Overlay,
        // 0.35 CSS px, transitions, stationary frame, seed 0, #26384c.
        gl.uniform1f(uniforms.contrast, 1.05);
        gl.uniform1f(uniforms.swirl, 0.35);
        gl.uniform1f(uniforms.grainTime, 0);
        gl.uniform1f(uniforms.grainMode, 1);
        gl.uniform1f(uniforms.grainSize, 0.35);
        gl.uniform1f(uniforms.grainDistribution, 2);
        gl.uniform1f(uniforms.grainSeed, 0);
        gl.uniform3fv(uniforms.grainColor, colorComponents('#26384c'));
        draw = () => {
          const current = latest.current;
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
          gl.uniform1f(uniforms.pixelRatio, pixelRatio);
          gl.uniform1f(uniforms.time, phase.current + current.seed);
          gl.uniform3fv(uniforms.colors, current.palette);
          gl.uniform1f(uniforms.amplitude, current.amplitude);
          gl.uniform1f(uniforms.distortion, current.amplitude);
          gl.uniform1f(uniforms.patternZoom, current.scale);
          gl.uniform1f(uniforms.grainIntensity, current.grainIntensity / 100);
          gl.uniform1f(uniforms.grainContrast, current.grainContrast / 100);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        canvas.style.visibility = '';
      } catch {
        release();
        canvas.style.visibility = 'hidden';
      }
    };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(bounds.width * pixelRatio));
      const height = Math.max(1, Math.round(bounds.height * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      update();
    };
    const loseContext = (event: Event) => {
      event.preventDefault();
      release();
      canvas.style.visibility = 'hidden';
    };
    const restoreContext = () => {
      initialize();
      resize();
    };

    updateRef.current = update;
    canvas.addEventListener('webglcontextlost', loseContext);
    canvas.addEventListener('webglcontextrestored', restoreContext);
    reducedMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('resize', resize);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    initialize();
    resize();

    return () => {
      updateRef.current = null;
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', loseContext);
      canvas.removeEventListener('webglcontextrestored', restoreContext);
      reducedMotion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('resize', resize);
      release();
    };
  }, [mode]);

  useLayoutEffect(() => {
    updateRef.current?.();
  }, [palette, speed, amplitude, scale, seed, grainIntensity, grainContrast]);

  return (
    <div className={styles.surface} data-liquid-gradient-mode={mode}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
