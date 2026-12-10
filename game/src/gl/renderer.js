// A small WebGL renderer: one shader (lit, textured, chrome, glowing), a key light and four point lights.

const VERTEX = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aUV;
uniform mat4 uModel;
uniform mat4 uViewProj;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vUV;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  vUV = aUV;
  gl_Position = uViewProj * world;
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColor;
varying vec2 vUV;
uniform int uMode;
uniform vec3 uTint;
uniform vec3 uEmissive;
uniform float uAlpha;
uniform float uShine;
uniform float uSpec;
uniform vec3 uEye;
uniform vec3 uKeyDir;
uniform vec3 uLightPos[4];
uniform vec3 uLightColor[4];
uniform sampler2D uTexture;

vec3 shade(vec3 base, vec3 n, vec3 v) {
  vec3 color = base * 0.34;
  float key = max(dot(n, uKeyDir), 0.0);
  color += base * key * 0.72;
  vec3 h = normalize(uKeyDir + v);
  color += vec3(1.0) * pow(max(dot(n, h), 0.0), uShine) * uSpec;
  for (int i = 0; i < 4; i++) {
    vec3 d = uLightPos[i] - vWorld;
    float dist = length(d);
    vec3 l = d / dist;
    float fall = 1.0 / (1.0 + dist * dist * 0.00004);
    color += base * uLightColor[i] * max(dot(n, l), 0.0) * fall;
    color += uLightColor[i] * pow(max(dot(n, normalize(l + v)), 0.0), uShine) * uSpec * fall;
  }
  return color;
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  vec3 base = vColor * uTint;
  vec3 color;
  if (uMode == 1) {
    vec3 tex = texture2D(uTexture, vUV).rgb;
    color = tex * uTint * 1.08;
    for (int i = 0; i < 4; i++) {
      vec3 d = uLightPos[i] - vWorld;
      float fall = 1.0 / (1.0 + dot(d, d) * 0.00008);
      color += tex * uLightColor[i] * 0.5 * fall;
      // the playfield is glossy: each light glints off it
      color += uLightColor[i] * pow(max(dot(n, normalize(normalize(d) + v)), 0.0), 60.0) * 1.4 * fall;
    }
  } else if (uMode == 4) {
    // cabinet: wood on top, night-harbour art on the side blades and back panel
    float along = vWorld.z + vWorld.x;
    if (n.y > 0.5) {
      color = shade(vec3(0.36, 0.21, 0.12) * (0.85 + 0.15 * sin(along * 0.09 + sin(along * 0.011) * 4.0)), n, v);
    } else {
      float h = vWorld.y / 120.0;
      vec3 art = mix(vec3(0.04, 0.06, 0.18), vec3(0.32, 0.14, 0.44), clamp(h, 0.0, 1.0));
      art += step(0.993, fract(sin(dot(floor(vec2(along, vWorld.y) / 5.0), vec2(12.99, 78.23))) * 43758.5)) * step(0.45, h);
      float crest = 0.3 + 0.05 * sin(along * 0.035);
      art = mix(art, mix(vec3(0.02, 0.12, 0.28), vec3(0.08, 0.42, 0.58), h / crest), smoothstep(crest + 0.012, crest - 0.012, h));
      art = mix(art, vec3(0.4, 0.7, 0.85), 1.0 - smoothstep(0.004, 0.02, abs(h - crest)));
      art = mix(art, vec3(0.25, 0.55, 0.72), 1.0 - smoothstep(0.003, 0.015, abs(h - crest + 0.11 + 0.03 * sin(along * 0.05 + 2.0))));
      art = mix(art, vec3(1.0, 0.78, 0.36), 1.0 - smoothstep(0.012, 0.02, abs(h - 0.9)));
      color = art + shade(art, n, v) * 0.35;
    }
  } else if (uMode == 2) {
    vec3 r = reflect(-v, n);
    float sky = clamp(r.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 env = mix(vec3(0.05, 0.08, 0.2), vec3(0.75, 0.85, 1.0), sky);
    env += vec3(1.0, 0.85, 0.6) * pow(max(dot(r, normalize(vec3(0.3, 0.9, 0.4))), 0.0), 40.0) * 1.6;
    env += vec3(0.4, 1.0, 0.8) * pow(max(dot(r, normalize(vec3(-0.6, 0.5, -0.6))), 0.0), 18.0) * 0.6;
    color = env * base + shade(base, n, v) * 0.25;
  } else if (uMode == 3) {
    color = base;
  } else {
    color = shade(base, n, v);
  }
  color += uEmissive;
  gl_FragColor = vec4(color, uAlpha);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

/** Open WebGL on the canvas; returns null when the browser has none, so the game falls back to 2D. */
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const attrib = {
    aPos: gl.getAttribLocation(program, 'aPos'),
    aNormal: gl.getAttribLocation(program, 'aNormal'),
    aColor: gl.getAttribLocation(program, 'aColor'),
    aUV: gl.getAttribLocation(program, 'aUV'),
  };
  const uniform = {};
  for (const name of ['uModel', 'uViewProj', 'uMode', 'uTint', 'uEmissive', 'uAlpha', 'uShine', 'uSpec', 'uEye', 'uKeyDir', 'uTexture']) uniform[name] = gl.getUniformLocation(program, name);
  uniform.uLightPos = gl.getUniformLocation(program, 'uLightPos');
  uniform.uLightColor = gl.getUniformLocation(program, 'uLightColor');
  gl.getExtension('OES_element_index_uint');
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { gl, program, attrib, uniform, texture };
}

/** Upload a mesh's arrays to GPU buffers once. */
export function uploadMesh(r, mesh) {
  const { gl } = r;
  const make = (data, target = gl.ARRAY_BUFFER) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return buffer;
  };
  return {
    position: make(new Float32Array(mesh.positions)),
    normal: make(new Float32Array(mesh.normals)),
    color: make(new Float32Array(mesh.colors)),
    uv: make(new Float32Array(mesh.uvs)),
    index: make(new Uint32Array(mesh.indices), gl.ELEMENT_ARRAY_BUFFER),
    count: mesh.indices.length,
  };
}

/** Per-frame setup: the viewport, the camera, the lights, and the playfield texture from its canvas. */
export function beginFrame(r, { width, height, viewProj, eye, keyDir, lights, textureCanvas, clear }) {
  const { gl, uniform } = r;
  gl.viewport(0, 0, width, height);
  gl.clearColor(clear[0], clear[1], clear[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uniform.uViewProj, false, viewProj);
  gl.uniform3fv(uniform.uEye, eye);
  gl.uniform3fv(uniform.uKeyDir, keyDir);
  const pos = new Float32Array(12);
  const col = new Float32Array(12);
  lights.slice(0, 4).forEach((l, i) => {
    pos.set(l.pos, i * 3);
    col.set(l.color, i * 3);
  });
  gl.uniform3fv(uniform.uLightPos, pos);
  gl.uniform3fv(uniform.uLightColor, col);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, r.texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureCanvas);
  gl.uniform1i(uniform.uTexture, 0);
}

/** Draw a mesh: mode 0 lit, 1 texture, 2 chrome, 3 emissive, 4 cabinet art; tint, glow, alpha, shine, specular. */
export function drawMesh(r, buffers, model, material) {
  const { gl, attrib, uniform } = r;
  const bind = (buffer, loc, size) => {
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  bind(buffers.position, attrib.aPos, 3);
  bind(buffers.normal, attrib.aNormal, 3);
  bind(buffers.color, attrib.aColor, 3);
  bind(buffers.uv, attrib.aUV, 2);
  gl.uniformMatrix4fv(uniform.uModel, false, model);
  gl.uniform1i(uniform.uMode, material.mode ?? 0);
  gl.uniform3fv(uniform.uTint, material.tint ?? [1, 1, 1]);
  gl.uniform3fv(uniform.uEmissive, material.emissive ?? [0, 0, 0]);
  gl.uniform1f(uniform.uAlpha, material.alpha ?? 1);
  gl.uniform1f(uniform.uShine, material.shine ?? 24);
  gl.uniform1f(uniform.uSpec, material.spec ?? 0.3);
  const blended = (material.alpha ?? 1) < 1;
  if (blended) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
  }
  gl.disable(gl.CULL_FACE);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index);
  gl.drawElements(gl.TRIANGLES, buffers.count, gl.UNSIGNED_INT, 0);
  if (blended) {
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }
}
