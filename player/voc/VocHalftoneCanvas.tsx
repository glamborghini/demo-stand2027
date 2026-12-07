import { useLayoutEffect, useRef } from 'react';
import { halftoneFrame, VOC_HALFTONE_MOTION, type HalftoneDot } from './VocDecorations.motion';
import halftoneData from './assets/decorations/halftone-dots.json';
import diamond from './assets/decorations/halftone-diamond.svg';
import styles from './VocHalftoneCanvas.module.css';

interface VocHalftoneCanvasProps {
  paused: boolean;
  reducedMotion: boolean;
}

const { dots } = halftoneData as { centerX: number; dots: HalftoneDot[] };
const GLYPH_WIDTH = 1.96438;
const GLYPH_HEIGHT = 1.96435;
const ANTIALIAS_PADDING = 1;
const MAX_OFFSET = VOC_HALFTONE_MOTION.gridPitch * VOC_HALFTONE_MOTION.waveAmplitudeRatio;
const bounds = dots.reduce((value, dot) => {
  const glyphWidth = GLYPH_WIDTH * dot.scaleX;
  const glyphHeight = GLYPH_HEIGHT * dot.scaleY;
  return {
    left: Math.min(value.left, dot.x - MAX_OFFSET),
    top: Math.min(value.top, dot.y - MAX_OFFSET),
    right: Math.max(value.right, dot.x + glyphWidth + MAX_OFFSET),
    bottom: Math.max(value.bottom, dot.y + glyphHeight + MAX_OFFSET),
  };
}, { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
const outputLeft = bounds.left - ANTIALIAS_PADDING;
const outputTop = bounds.top - ANTIALIAS_PADDING;
const outputWidth = bounds.right - bounds.left + ANTIALIAS_PADDING * 2;
const outputHeight = bounds.bottom - bounds.top + ANTIALIAS_PADDING * 2;

const VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec2 a_local;
attribute vec2 a_uv;
attribute vec2 a_scale;
attribute vec2 a_center;
attribute float a_envelope;
uniform vec2 u_logicalExtent;
uniform vec2 u_boundsOrigin;
uniform float u_time;
uniform float u_motionEnabled;
uniform float u_gridPitch;
uniform float u_waveAmplitudeRatio;
uniform float u_wavePhase;
uniform float u_waveTimeSpeed;
uniform float u_waveLateralRatio;
varying vec2 v_uv;
void main() {
  vec2 offset = vec2(0.0);
  if (u_motionEnabled > 0.5 && a_envelope > 0.001) {
    float phase = a_center.x * u_wavePhase - u_time * u_waveTimeSpeed;
    float maximum = u_gridPitch * u_waveAmplitudeRatio * a_envelope;
    float dx = sin(phase * 0.65 + a_center.y * 0.008) * maximum * u_waveLateralRatio;
    float dy = sin(phase) * maximum;
    float magnitude = length(vec2(dx, dy));
    float cap = magnitude <= maximum || magnitude == 0.0 ? 1.0 : maximum / magnitude;
    offset = vec2(dx, dy) * cap;
  }
  vec2 logicalPosition = a_position + a_local * a_scale + offset - u_boundsOrigin;
  vec2 clipPosition = vec2(logicalPosition.x / u_logicalExtent.x * 2.0 - 1.0,
    1.0 - logicalPosition.y / u_logicalExtent.y * 2.0);
  gl_Position = vec4(clipPosition, 0.0, 1.0);
  v_uv = a_uv;
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D u_texture;
uniform float u_opacity;
varying vec2 v_uv;
void main() {
  gl_FragColor = texture2D(u_texture, v_uv) * u_opacity;
}
`;

interface Resources {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  texture: WebGLTexture;
  time: WebGLUniformLocation;
  motionEnabled: WebGLUniformLocation;
  vertexCount: number;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeVertexData() {
  const corners = [
    [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0, 0],
    [0, 1, 0, 0], [1, 0, 1, 1], [1, 1, 1, 0],
  ];
  const values = new Float32Array(dots.length * corners.length * 11);
  let cursor = 0;
  for (const dot of dots) {
    for (const [x, y, u, v] of corners) {
      values[cursor++] = dot.x;
      values[cursor++] = dot.y;
      values[cursor++] = x * GLYPH_WIDTH;
      values[cursor++] = y * GLYPH_HEIGHT;
      values[cursor++] = u;
      values[cursor++] = v;
      values[cursor++] = dot.scaleX;
      values[cursor++] = dot.scaleY;
      values[cursor++] = dot.centerX;
      values[cursor++] = dot.centerY;
      values[cursor++] = dot.envelope;
    }
  }
  return values;
}

function createResources(gl: WebGLRenderingContext, textureSource: HTMLCanvasElement): Resources | null {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!buffer || !texture) {
    if (buffer) gl.deleteBuffer(buffer);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const vertexData = makeVertexData();
  gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);
  const stride = 11 * Float32Array.BYTES_PER_ELEMENT;
  const attributes: Array<[string, number, number]> = [
    ['a_position', 2, 0], ['a_local', 2, 2], ['a_uv', 2, 4],
    ['a_scale', 2, 6], ['a_center', 2, 8], ['a_envelope', 1, 10],
  ];
  for (const [name, size, offset] of attributes) {
    const location = gl.getAttribLocation(program, name);
    if (location < 0) continue;
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset * Float32Array.BYTES_PER_ELEMENT);
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureSource);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.STENCIL_TEST);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const required = [
    uniform('u_logicalExtent'), uniform('u_boundsOrigin'), uniform('u_time'),
    uniform('u_motionEnabled'), uniform('u_opacity'), uniform('u_texture'), uniform('u_gridPitch'),
    uniform('u_waveAmplitudeRatio'), uniform('u_wavePhase'), uniform('u_waveTimeSpeed'), uniform('u_waveLateralRatio'),
  ];
  if (required.some((value) => value === null)) {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    return null;
  }
  gl.uniform2f(required[0]!, outputWidth, outputHeight);
  gl.uniform2f(required[1]!, outputLeft, outputTop);
  gl.uniform1f(required[4]!, 0.7);
  gl.uniform1i(required[5]!, 0);
  gl.uniform1f(required[6]!, VOC_HALFTONE_MOTION.gridPitch);
  gl.uniform1f(required[7]!, VOC_HALFTONE_MOTION.waveAmplitudeRatio);
  gl.uniform1f(required[8]!, VOC_HALFTONE_MOTION.wavePhase);
  gl.uniform1f(required[9]!, VOC_HALFTONE_MOTION.waveTimeSpeed);
  gl.uniform1f(required[10]!, VOC_HALFTONE_MOTION.waveLateralRatio);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.clearColor(0, 0, 0, 0);
  return {
    program, buffer, texture,
    time: required[2]!, motionEnabled: required[3]!,
    vertexCount: dots.length * 6,
  };
}

export function VocHalftoneCanvas({ paused, reducedMotion }: VocHalftoneCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const webglRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ paused, reducedMotion });
  const synchronizeRef = useRef<(() => void) | null>(null);
  propsRef.current = { paused, reducedMotion };

  useLayoutEffect(() => {
    const root = rootRef.current;
    const canvas = webglRef.current;
    const fallback = fallbackRef.current;
    if (!root || !canvas || !fallback) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let gl: WebGLRenderingContext | null = null;
    let resources: Resources | null = null;
    let textureCanvas: HTMLCanvasElement | null = null;
    let fallbackContext: CanvasRenderingContext2D | null = null;
    let image: HTMLImageElement | null = new Image();
    let animationFrame = 0;
    let resizeFrame = 0;
    let startedAt = 0;
    let elapsedSeconds = 0;
    let hasAnimated = false;
    let contextLost = false;
    let alive = true;

    const staticFallback = () => {
      if (!textureCanvas) return;
      fallbackContext ??= fallback.getContext('2d', { alpha: true });
      if (!fallbackContext) return;
      fallbackContext.clearRect(0, 0, fallback.width, fallback.height);
      fallbackContext.save();
      fallbackContext.scale(fallback.width / outputWidth, fallback.height / outputHeight);
      fallbackContext.globalAlpha = 0.7;
      for (const dot of dots) {
        const offset = hasAnimated && !propsRef.current.reducedMotion && !preference.matches
          ? halftoneFrame(dot, elapsedSeconds) : { dx: 0, dy: 0 };
        fallbackContext.drawImage(
          textureCanvas,
          dot.x + offset.dx - outputLeft,
          dot.y + offset.dy - outputTop,
          GLYPH_WIDTH * dot.scaleX,
          GLYPH_HEIGHT * dot.scaleY,
        );
      }
      fallbackContext.restore();
    };

    const draw = (time: number, motionEnabled: boolean) => {
      if (!gl || !resources || contextLost || !alive) return;
      gl.uniform1f(resources.time, time);
      gl.uniform1f(resources.motionEnabled, motionEnabled ? 1 : 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, resources.vertexCount);
    };

    const setFallback = (enabled: boolean) => {
      if (enabled) {
        root.dataset.fallback = '';
        fallback.width = Math.max(1, canvas.width);
        fallback.height = Math.max(1, canvas.height);
        staticFallback();
      } else {
        delete root.dataset.fallback;
        fallback.width = 1;
        fallback.height = 1;
      }
    };

    const resize = () => {
      if (!alive) return;
      const rect = canvas.getBoundingClientRect();
      const nextRatio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(rect.width * nextRatio));
      const height = Math.max(1, Math.round(rect.height * nextRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (gl && resources) {
        gl.viewport(0, 0, width, height);
        draw(elapsedSeconds, hasAnimated && !propsRef.current.reducedMotion && !preference.matches);
      }
      if (root.hasAttribute('data-fallback')) {
        if (fallback.width !== width || fallback.height !== height) {
          fallback.width = width;
          fallback.height = height;
        }
        staticFallback();
      }
    };

    const scheduleResize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(resize);
    };

    const tick = (now: number) => {
      animationFrame = 0;
      if (!alive || !resources || !textureCanvas || contextLost || document.visibilityState === 'hidden' || propsRef.current.paused || propsRef.current.reducedMotion || preference.matches) return;
      elapsedSeconds = (now - startedAt) * 0.001;
      hasAnimated = true;
      draw(elapsedSeconds, true);
      animationFrame = requestAnimationFrame(tick);
    };

    const synchronize = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      if (!alive) return;
      if (propsRef.current.reducedMotion || preference.matches) {
        elapsedSeconds = 0;
        hasAnimated = false;
        draw(0, false);
        if (root.hasAttribute('data-fallback')) staticFallback();
      } else if (propsRef.current.paused || contextLost || document.visibilityState === 'hidden') {
        if (!hasAnimated) draw(0, false);
      } else if (resources && textureCanvas) {
        startedAt = performance.now() - elapsedSeconds * 1000;
        animationFrame = requestAnimationFrame(tick);
      }
    };
    synchronizeRef.current = synchronize;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      setFallback(true);
    };
    const onContextRestored = () => {
      if (!gl || !textureCanvas) return;
      resources = createResources(gl, textureCanvas);
      contextLost = false;
      setFallback(!resources);
      synchronize();
      resize();
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    const observer = new ResizeObserver(scheduleResize);
    observer.observe(root);
    window.addEventListener('resize', scheduleResize);
    preference.addEventListener('change', synchronize);
    document.addEventListener('visibilitychange', synchronize);

    image.onload = () => {
      if (!alive || !image) return;
      const source = document.createElement('canvas');
      source.width = 128;
      source.height = 128;
      const context = source.getContext('2d', { alpha: true });
      if (!context) return;
      context.clearRect(0, 0, source.width, source.height);
      context.drawImage(image, 0, 0, source.width, source.height);
      textureCanvas = source;
      try {
        gl = canvas.getContext('webgl', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: true });
      } catch {
        gl = null;
      }
      if (!gl) {
        resize();
        setFallback(true);
        return;
      }
      resources = createResources(gl, source);
      resize();
      setFallback(!resources);
      synchronize();
    };
    image.onerror = () => {
      image = null;
      resize();
      setFallback(true);
    };
    image.src = diamond;
    scheduleResize();
    synchronize();

    return () => {
      alive = false;
      synchronizeRef.current = null;
      cancelAnimationFrame(animationFrame);
      cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleResize);
      preference.removeEventListener('change', synchronize);
      document.removeEventListener('visibilitychange', synchronize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (image) {
        image.onload = null;
        image.onerror = null;
        image.src = '';
      }
      if (gl && resources) {
        gl.deleteTexture(resources.texture);
        gl.deleteBuffer(resources.buffer);
        gl.deleteProgram(resources.program);
      }
    };
  }, []);

  useLayoutEffect(() => {
    synchronizeRef.current?.();
  }, [paused, reducedMotion]);

  return <div
    ref={rootRef}
    className={styles.root}
    style={{ left: outputLeft, top: outputTop, width: outputWidth, height: outputHeight }}
    data-voc-halftone=""
    aria-hidden="true"
  >
    <canvas ref={fallbackRef} className={`${styles.canvas} ${styles.fallback}`} />
    <canvas ref={webglRef} className={`${styles.canvas} ${styles.webgl}`} />
  </div>;
}
