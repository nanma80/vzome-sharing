import { models, shapes } from "./geometry.js";

const canvas = document.querySelector("canvas");
const status = document.querySelector("#status");
let step = new URLSearchParams(location.search).get("step") === "1" ? 1 : 2;
// Match the strut and connector colors in the interlocking icosahedra guide.
const strutColors = [[0, 142, 194], [255, 0, 0], [255, 255, 51]];
const ballColor = [242, 242, 242];

function turnView([x,y,z],dx,dy){
  const c=Math.cos(dx), s=Math.sin(dx), C=Math.cos(dy), S=Math.sin(dy)
  const right=x.map((a,i)=>c*a+s*z[i])
  const forward=z.map((a,i)=>-s*x[i]+c*a)
  return [right,y.map((a,i)=>C*a-S*forward[i]),forward.map((a,i)=>S*y[i]+C*a)]
}

const axis = [1, 1, 1].map(value => value / Math.sqrt(3));
const right = [1, -1, 0].map(value => value / Math.sqrt(2));
const up = [1, 1, -2].map(value => value / Math.sqrt(6));
const initialView = [right, up, axis];
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const add = (a, b) => a.map((value, i) => value + b[i]);
const sub = (a, b) => a.map((value, i) => value - b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

function init() {
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) throw new Error("WebGL is unavailable");
  const program=gl.createProgram()
  function shader(type,source){
    const s=gl.createShader(type)
    gl.shaderSource(s,source)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s))
    gl.attachShader(program,s)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos;
    attribute vec3 normal;
    uniform mat3 view;
    uniform float scale;
    varying vec3 surfaceNormal;
    void main(){
      vec3 p=view*pos;
      gl_Position=vec4(p.xy*scale,-p.z/45.0,1.0);
      surfaceNormal=view*normal;
    }
  `)
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform vec3 color;
    varying vec3 surfaceNormal;
    void main(){
      vec3 n=normalize(surfaceNormal);
      if(!gl_FrontFacing)n=-n;
      float shade=.56+.44*max(0.0,dot(n,normalize(vec3(-.35,.60,1.0))));
      gl_FragColor=vec4(color*shade,1.0);
    }
  `)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(239 / 255, 247 / 255, 255 / 255, 1)
  const pos=gl.getAttribLocation(program,'pos'), normal=gl.getAttribLocation(program,'normal')
  const view=gl.getUniformLocation(program,'view'), scale=gl.getUniformLocation(program,'scale'), color=gl.getUniformLocation(program,'color')
  gl.enableVertexAttribArray(pos)
  gl.enableVertexAttribArray(normal)
  function buildBuffer(parts, rgb) {
    const values = [];
    for (const [kind, translation, rotation] of parts) {
      const [vertices, indices] = shapes[kind];
      const points = vertices.map(point => add(translation, rotation.map(row => dot(row, point))));
      for (let i = 0; i < indices.length; i += 3) {
        const a = points[indices[i]], b = points[indices[i + 1]], c = points[indices[i + 2]];
        const n = cross(sub(b, a), sub(c, a));
        const length = Math.hypot(...n);
        if (length < 1e-9) continue;
        const unit = n.map(value => value / length);
        for (const point of [a, b, c]) values.push(...point, ...unit);
      }
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    return { buffer, count: values.length / 6, rgb: rgb.map(value => value / 255) };
  }

  const buffers = models.map(model => [
    buildBuffer(model.flat().filter(([kind]) => kind === 0), ballColor),
    ...model.map((component, i) => buildBuffer(component.filter(([kind]) => kind === 1), strutColors[i])),
  ]);

  let viewTurn = initialView;
  let zoom = 1;
  let drag;

  function draw() {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (!size) return;
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    gl.viewport(0, 0, size, size);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(view, false, viewTurn[0].flatMap((_, i) => viewTurn.map(row => row[i])));
    gl.uniform1f(scale, zoom * (step === 2 ? .070 : .118));
    buffers[step - 1].forEach(({ buffer, count, rgb }) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
      gl.uniform3fv(color, rgb);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    });
  }

  function adjustZoom(factor) {
    zoom = Math.max(.45, Math.min(3, zoom * factor));
    draw();
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    viewTurn = turnView(viewTurn, (event.clientX - drag.x) * .01, (event.clientY - drag.y) * .01);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    draw();
  });
  canvas.addEventListener("lostpointercapture", event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });
  canvas.addEventListener("keydown", event => {
    const turns = {
      ArrowLeft: [-.12, 0], ArrowRight: [.12, 0],
      ArrowUp: [0, -.12], ArrowDown: [0, .12],
    };
    if (!Object.hasOwn(turns, event.key)) return;
    event.preventDefault();
    viewTurn = turnView(viewTurn, ...turns[event.key]);
    draw();
  });
  document.querySelector("#zoom-out").onclick = () => adjustZoom(1 / 1.2);
  document.querySelector("#zoom-in").onclick = () => adjustZoom(1.2);
  document.querySelector("#reset").onclick = () => {
    zoom = 1;
    viewTurn = initialView;
    draw();
  };

  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    if (event.data?.type !== "dodecahedra-step" || ![1, 2].includes(event.data.step)) return;
    step = event.data.step;
    draw();
  });

  new ResizeObserver(draw).observe(canvas);
  draw();
  status.hidden = true;
}

try {
  init();
} catch (error) {
  status.textContent = "The 3D viewer needs a browser with WebGL enabled.";
  console.error(error);
}
