import { MESH_FRAGMENT_SHADER } from './vendor/alchemy/meshShader.mjs';

const roleSettings = {
  predp: { seed: 8.25, stop: 0, red: '#c41400', redStop: 1 },
  buh: { seed: 7.25, stop: 1 },
  fin: { seed: 11.5, stop: 2 },
  boss: { seed: -3, stop: 3 },
};

const vertexSource = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export function getRoleMesh(role) {
  const { seed, stop, red, redStop } = roleSettings[role.id];
  const stops = Array(5).fill(role.color);
  if (red) {
    // At the entrepreneur's phase these anchors cover the warm side of the panel.
    for (const index of [redStop, 3, 4]) stops[index] = red;
  }
  const colors = new Float32Array(stops.flatMap((hex, index) => {
    const strength = index === stop || index === redStop ? 0.58 : 0.28;
    return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255 * strength);
  }));
  return { seed, colors, red };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export function createFooterMesh(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, MESH_FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (vertex && fragment && program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (program) gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const resolution = gl.getUniformLocation(program, 'uResolution');
  const time = gl.getUniformLocation(program, 'uTime');
  const colors = gl.getUniformLocation(program, 'uColors[0]');
  gl.uniform1f(gl.getUniformLocation(program, 'uPatternZoom'), 0.53);
  gl.uniform1f(gl.getUniformLocation(program, 'uDistortion'), 0.21);
  gl.uniform1f(gl.getUniformLocation(program, 'uSwirl'), 0.35);
  gl.uniform1f(gl.getUniformLocation(program, 'uContrast'), 1.05);

  return {
    resize(width, height) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
    },
    draw(palette, phase) {
      gl.uniform1f(time, phase);
      gl.uniform3fv(colors, palette);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
