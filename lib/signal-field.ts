/**
 * The particle field behind the page.
 *
 * One set of points morphs between six shapes as the visitor scrolls:
 *   0 portrait, 1 scan, 2 text, 3 signals, 4 fusion knot, 5 name
 *
 * Any element with `data-stage="n"` pulls the field towards shape n as it
 * scrolls into view. The field only animates while an element marked
 * `data-field-visible` is on screen.
 */

type RGB = readonly [number, number, number];
type Placement = [x: number, y: number, scale: number];

const IVORY: RGB = [0.95, 0.92, 0.86];
const ICE: RGB = [0.62, 0.82, 1];
const AMBER: RGB = [1, 0.75, 0.36];
const CORAL: RGB = [1, 0.42, 0.36];

const PORTRAIT = 0;
const FUSION = 4;
const NAME = 5;

const SUBTYPES = ["luminal A", "luminal B", "HER2-enriched", "triple-negative"];

/** x, y, z, brightness, r, g, b */
const STRIDE = 7;
const WIDE = 900;

const VERTEX_SHADER = `
precision highp float;
attribute vec4 a, b;
attribute vec3 ca, cb;
attribute float r;
uniform float m, t, asp, px, ka, kb, depth, push;
uniform vec3 pa, pb;
uniform vec2 mouse;
varying vec3 col;
varying float al;

// Per-shape motion: signals run along their rows, the knot turns, the rest breathe.
vec3 move(vec3 p, float k) {
  if (k > 2.5 && k < 3.5) {
    float row = p.z * 11.;
    float e = .35 + .65 * pow(.5 + .5 * sin(p.x * 2.3 - t * .7 + row * 1.7), 2.);
    p.y += (sin(p.x * 17. + t * 2.1 + row * 4.) * .034
          + sin(p.x * 39. - t * 3.4 + row * 2.3) * .022
          + sin(p.x * 83. + t * 5. + row * 9.) * .012) * e * 1.6;
    p.z = 0.;
  } else if (k > 3.5 && k < 4.5) {
    float c = cos(t * .32), s = sin(t * .32);
    p.xz = mat2(c, -s, s, c) * p.xz;
    float q = cos(.42), w = sin(.42);
    p.yz = mat2(q, w, -w, q) * p.yz;
  } else {
    p.xy += vec2(sin(t * .8 + r * 40.), cos(t * .7 + r * 57.)) * .0035;
  }
  return p;
}

void main() {
  float u = smoothstep(r * .45, r * .45 + .55, m);
  vec3 A = move(a.xyz, ka), B = move(b.xyz, kb);
  A.xy = A.xy * pa.z + pa.xy;
  B.xy = B.xy * pb.z + pb.xy;
  vec3 p = mix(A, B, u);

  float g = sin(u * 3.14159);
  p.xy += vec2(sin(p.y * 5. + r * 9. + t * .4), cos(p.x * 5. + r * 7. - t * .3)) * g * .17;
  p.z += g * (r - .5) * 1.1;

  // The cursor pushes points aside, except on the portrait.
  p.xy += mouse * p.z * vec2(.13, .09) * depth;
  vec2 d = p.xy - mouse * vec2(asp, 1.);
  float l = length(d);
  p.xy += d / (l + .001) * exp(-l * l * 42.) * .085 * push * mix(step(.5, ka), step(.5, kb), u);

  float s = 1. / (1. - p.z * .22);
  gl_Position = vec4(p.x * s / asp, p.y * s, 0., 1.);
  float br = mix(a.w, b.w, u);
  gl_PointSize = px * (.7 + br * 1.05) * s * (1. + g * .4);
  col = mix(ca, cb, u);
  al = clamp(br * s * s * .92, .08, 1.);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec3 col;
varying float al;
void main() {
  float k = smoothstep(.5, .18, length(gl_PointCoord - .5));
  gl_FragColor = vec4(col * k * al, 1.);
}`;

const UNIFORMS = [
  "m", "t", "asp", "px", "ka", "kb", "depth", "push", "pa", "pb", "mouse",
] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const noise = (x: number, y: number) => {
  const a = Math.floor(x);
  const b = Math.floor(y);
  const u = smoothstep(0, 1, x - a);
  const v = smoothstep(0, 1, y - b);
  return (
    (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) +
    (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v
  );
};

/** Pixels of whatever `draw` paints on an offscreen canvas. */
function rasterize(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas is unavailable");
  draw(ctx);
  return ctx.getImageData(0, 0, w, h).data;
}

function createShapes(
  count: number,
  image: HTMLImageElement,
  name: string,
  fontFamily: string,
) {
  // Seeded, so the shapes look the same on every visit.
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const put = (
    out: Float32Array, i: number,
    x: number, y: number, z: number, brightness: number, color: RGB,
  ) => {
    out[i] = x;
    out[i + 1] = y;
    out[i + 2] = z;
    out[i + 3] = brightness;
    out[i + 4] = color[0];
    out[i + 5] = color[1];
    out[i + 6] = color[2];
  };

  /** Places points in proportion to `weight`, evenly enough to avoid clumps. */
  const sample = (
    w: number,
    h: number,
    weight: Float32Array,
    place: (out: Float32Array, i: number, x: number, y: number, cell: number) => void,
  ) => {
    const cumulative = new Float64Array(w * h);
    let sum = 0;
    for (let i = 0; i < cumulative.length; i++) {
      sum += weight[i];
      cumulative[i] = sum;
    }
    const out = new Float32Array(count * STRIDE);
    let cell = 0;
    for (let k = 0; k < count; k++) {
      const target = ((k + random()) / count) * sum;
      while (cell < cumulative.length - 1 && cumulative[cell] < target) cell++;
      place(out, k * STRIDE, (cell % w) + random(), Math.floor(cell / w) + random(), cell);
    }
    return out;
  };

  const portrait = () => {
    const n = 520;
    const px = rasterize(n, n, (ctx) => ctx.drawImage(image, 0, 0, n, n));
    const light = new Float32Array(n * n);
    const tone = new Float32Array(n * n);
    const weight = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      light[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
    }

    // Summed-area table, for the local average that sharpens facial features.
    const m = n + 1;
    const area = new Float64Array(m * m);
    for (let y = 0; y < n; y++) {
      let row = 0;
      for (let x = 0; x < n; x++) {
        row += light[y * n + x];
        area[(y + 1) * m + x + 1] = area[y * m + x + 1] + row;
      }
    }

    const radius = 16;
    for (let y = 2; y < n - 2; y++) {
      for (let x = 2; x < n - 2; x++) {
        const i = y * n + x;
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(n, x + radius);
        const y0 = Math.max(0, y - radius);
        const y1 = Math.min(n, y + radius);
        const average =
          (area[y1 * m + x1] - area[y0 * m + x1] - area[y1 * m + x0] + area[y0 * m + x0]) /
          ((x1 - x0) * (y1 - y0));
        const edge = Math.hypot(
          light[i + 2] - light[i - 2],
          light[i + 2 * n] - light[i - 2 * n],
        );
        const hi = Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
        const lo = Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
        // The backdrop, hair and shirt are grey, so saturation isolates skin.
        const skin = smoothstep(0.12, 0.24, (hi - lo) / Math.max(hi, 40));
        const contrast = clamp01(light[i] * 0.95 + (light[i] - average) * 1.5);
        const fade =
          (1 - smoothstep(0.84, 0.99, y / n)) *
          smoothstep(0.02, 0.08, x / n) *
          (1 - smoothstep(0.92, 0.98, x / n));
        tone[i] = Math.max(contrast, 0.5 * smoothstep(0.018, 0.1, edge) * (1 - skin));
        weight[i] =
          (skin * (0.06 + Math.pow(contrast, 1.9) * 1.5) +
            smoothstep(0.018, 0.13, edge) * 0.62 +
            smoothstep(0.62, 0.9, light[i]) * 0.12) *
          fade;
      }
    }
    return sample(n, n, weight, (out, i, x, y, cell) =>
      put(
        out, i,
        (x / n - 0.5) * 2.3, (0.5 - y / n) * 2.3, (light[cell] - 0.35) * 0.6,
        0.1 + tone[cell] * 0.72, IVORY,
      ),
    );
  };

  const scan = () => {
    const n = 360;
    const weight = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const X = (x / n) * 2 - 1;
        const Y = 1 - (y / n) * 2;
        const r = Math.hypot((X + 0.72) / 1.42, (Y + 0.04 * X) / 0.93);
        if (X < -0.72 || r > 1) continue;
        const rx = X + 0.14 * noise(X * 3 + 9, Y * 3);
        const ry = Y + 0.14 * noise(X * 3, Y * 3 + 5);
        let fibre = 0;
        let amplitude = 1;
        let frequency = 4;
        for (let k = 0; k < 4; k++) {
          const ridge = noise(rx * frequency * 0.55 + k * 7, ry * frequency * 1.5);
          fibre += amplitude * (1 - Math.abs(ridge * 2 - 1));
          amplitude *= 0.55;
          frequency *= 2;
        }
        fibre = Math.pow(fibre / 2.05, 4.2);
        const lesion = Math.exp(-((X - 0.06) ** 2 + (Y - 0.2) ** 2) / 0.0055);
        weight[y * n + x] =
          fibre * (1 - smoothstep(0.55, 1, r)) * 1.2 +
          0.02 +
          smoothstep(0.972, 0.99, r) * 0.7 +
          lesion * 2.2;
      }
    }
    const out = sample(n, n, weight, (o, i, x, y, cell) =>
      put(
        o, i,
        (x / n) * 2 - 1, 1 - (y / n) * 2, (hash(cell, 1) - 0.5) * 0.35,
        0.3 + Math.min(1, weight[cell] * 0.7), ICE,
      ),
    );
    // Detection box around the bright region.
    for (let k = 0; k < Math.floor(count * 0.022); k++) {
      const i = Math.floor(random() * count) * STRIDE;
      const t = random() * 4;
      const side = Math.floor(t);
      const u = (t - side) * 2 - 1;
      const [bx, by] = [[u, 1], [u, -1], [1, u], [-1, u]][side];
      put(out, i, 0.06 + bx * 0.2, 0.2 + by * 0.2, 0.1, 1, AMBER);
    }
    return out;
  };

  const words = (lines: string[], w: number, h: number, weightValue: number, color: RGB) => {
    const px = rasterize(w, h, (ctx) => {
      const setSize = (size: number) => {
        ctx.font = `${weightValue} ${size}px ${fontFamily}`;
        if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
        return Math.max(...lines.map((line) => ctx.measureText(line).width));
      };
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "middle";
      const width = setSize((100 * w * 0.97) / setSize(100));
      lines.forEach((line, i) =>
        ctx.fillText(line, (w - width) / 2, (h * (i + 0.5)) / lines.length),
      );
    });
    const weight = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) weight[i] = px[i * 4 + 3] / 255;
    return sample(w, h, weight, (out, i, x, y) =>
      put(
        out, i,
        (x / w) * 2 - 1, ((1 - (y / h) * 2) * h) / w, (random() - 0.5) * 0.12,
        0.65 + random() * 0.4, color,
      ),
    );
  };

  const signals = () => {
    const rows = 11;
    const out = new Float32Array(count * STRIDE);
    for (let k = 0; k < count; k++) {
      const along = (k * rows) / count;
      const row = Math.floor(along);
      put(
        out, k * STRIDE,
        ((along % 1) * 2 - 1) * 1.08,
        0.86 - (row * 1.72) / (rows - 1) + (random() - 0.5) * 0.008,
        row / rows,
        0.45 + random() * 0.55, CORAL,
      );
    }
    return out;
  };

  /** A trefoil knot: three lobes, one colour per kind of data. */
  const fusion = () => {
    const out = new Float32Array(count * STRIDE);
    const colors = [ICE, AMBER, CORAL];
    const curve = (t: number) => [
      (Math.sin(t) + 2 * Math.sin(2 * t)) / 3,
      (Math.cos(t) - 2 * Math.cos(2 * t)) / 3,
      -Math.sin(3 * t) / 2.6,
    ];
    for (let k = 0; k < count; k++) {
      const t = (k / count) * Math.PI * 2;
      const angle = random() * Math.PI * 2;
      const tube = 0.19 * Math.sqrt(0.35 + 0.65 * random());
      const p = curve(t);
      const q = curve(t + 0.01);
      const step = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const T = [(q[0] - p[0]) / step, (q[1] - p[1]) / step, (q[2] - p[2]) / step];
      const flat = Math.hypot(T[0], T[1]) || 1;
      const A = [-T[1] / flat, T[0] / flat, 0];
      const B = [-T[2] * A[1], T[2] * A[0], T[0] * A[1] - T[1] * A[0]];
      const at = (i: number) =>
        (p[i] + tube * (Math.cos(angle) * A[i] + Math.sin(angle) * B[i])) * 0.86;

      const third = (k / count) * 3;
      const from = colors[Math.floor(third)];
      const to = colors[(Math.floor(third) + 1) % 3];
      const blend = smoothstep(0.72, 1, third % 1);
      const channel = (i: number) => from[i] + (to[i] - from[i]) * blend;
      put(
        out, k * STRIDE, at(0), at(1), at(2), 0.4 + random() * 0.5,
        [channel(0), channel(1), channel(2)],
      );
    }
    return out;
  };

  const builders = [
    portrait,
    scan,
    () => words(SUBTYPES, 720, 620, 700, AMBER),
    signals,
    fusion,
    () => words([name], 1200, 330, 800, IVORY),
  ];
  return { builders, random };
}

function createProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const;
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Could not create shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed to compile");
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Program failed to link");
  }
  return program;
}

export type SignalFieldOptions = {
  /** Square photo, drawn as the first shape. */
  photo: string;
  /** Word drawn as the last shape. */
  name: string;
  /** Called if the field cannot run, so the page can show a plain photo. */
  onUnavailable: () => void;
};

/** Starts the field and returns a function that stops it. */
export function startSignalField(
  canvas: HTMLCanvasElement,
  { photo, name, onUnavailable }: SignalFieldOptions,
): () => void {
  const context = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!context) {
    onUnavailable();
    return () => {};
  }
  const gl = context;

  const stop = new AbortController();
  const { signal } = stop;
  const buffers: WebGLBuffer[] = [];
  let program: WebGLProgram | null = null;
  let frame = 0;

  const dispose = () => {
    if (signal.aborted) return;
    stop.abort();
    cancelAnimationFrame(frame);
    buffers.forEach((buffer) => gl.deleteBuffer(buffer));
    gl.deleteProgram(program);
  };
  const giveUp = (error?: unknown) => {
    if (signal.aborted) return;
    if (error) console.error("Signal field stopped:", error);
    dispose();
    onUnavailable();
  };
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      // Asks the browser to send `webglcontextrestored` when it can.
      event.preventDefault();
      giveUp();
    },
    { signal },
  );

  const run = async () => {
    const fontFamily = getComputedStyle(document.body).fontFamily;
    const image = new Image();
    image.src = photo;
    await Promise.all([
      image.decode(),
      // The lettering still works in a fallback font, so a failure here is fine.
      document.fonts.load(`800 80px ${fontFamily}`, name).catch(() => []),
    ]);
    if (signal.aborted) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const compact = innerWidth < WIDE;
    const count = compact ? 20000 : 38000;
    const { builders, random } = createShapes(count, image, name, fontFamily);

    program = createProgram(gl);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0.035, 0.055, 0.082, 1);

    const linked = program;
    const uniform = Object.fromEntries(
      UNIFORMS.map((key) => [key, gl.getUniformLocation(linked, key)]),
    ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
    const attribute = (key: string) => {
      const location = gl.getAttribLocation(linked, key);
      gl.enableVertexAttribArray(location);
      return location;
    };
    const attributes = {
      a: attribute("a"), b: attribute("b"),
      ca: attribute("ca"), cb: attribute("cb"),
      r: attribute("r"),
    };

    const upload = (data: Float32Array) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      buffers.push(buffer);
      return buffer;
    };
    upload(Float32Array.from({ length: count }, random));
    gl.vertexAttribPointer(attributes.r, 1, gl.FLOAT, false, 0, 0);

    // Shapes are built on first use; the rest are prepared after the first paint.
    const shapes: (WebGLBuffer | undefined)[] = [];
    const shape = (k: number) => (shapes[k] ??= upload(builders[k]()));
    const bind = (k: number, position: number, color: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, shape(k));
      gl.vertexAttribPointer(position, 4, gl.FLOAT, false, STRIDE * 4, 0);
      gl.vertexAttribPointer(color, 3, gl.FLOAT, false, STRIDE * 4, 16);
    };

    let aspect = 1;
    let pointSize = 1;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const { clientWidth, clientHeight } = canvas;
      canvas.width = clientWidth * dpr;
      canvas.height = clientHeight * dpr;
      aspect = clientWidth / clientHeight;
      pointSize = dpr * Math.max(1.2, (clientHeight / 900) * 1.5) * (compact ? 1.05 : 1);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const placement = (k: number): Placement => {
      const wide = innerWidth >= WIDE;
      const zoom = k === PORTRAIT ? (wide ? 1.12 : 1.15) : 1;
      if (k === NAME) return [0, wide ? 0.3 : 0.42, aspect * 0.9];
      if (!wide) return [0, k === PORTRAIT ? 0.3 : 0.4, Math.min(aspect * 0.92, 0.56) * zoom];
      return [
        aspect * (k === PORTRAIT ? 0.44 : 0.46),
        k === PORTRAIT ? 0.02 : 0,
        Math.min(aspect * 0.46, 0.8) * zoom,
      ];
    };

    const stages = [...document.querySelectorAll<HTMLElement>("[data-stage]")];
    const windows = [...document.querySelectorAll<HTMLElement>("[data-field-visible]")];
    const scrollTarget = () =>
      stages.reduce((stage, element) => {
        const top = element.getBoundingClientRect().top / innerHeight;
        const progress = clamp01((0.92 - top) / 0.72);
        if (progress === 0) return stage;
        return Math.max(stage, Number(element.dataset.stage) - 1 + progress);
      }, 0);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, push: 0, active: 0 };
    let stage = scrollTarget();
    let intro = reducedMotion || stage > 0 ? 1 : 0;
    let clock = 2;
    let last = performance.now();
    let running = false;

    const draw = (now: number) => {
      const elapsed = Math.max(0, (now - last) / 1000);
      const dt = Math.min(0.05, elapsed);
      const ease = (rate: number) => 1 - Math.exp(-dt * rate);
      last = now;
      if (!reducedMotion) clock += dt;

      const target = scrollTarget();
      if (reducedMotion) stage = Math.round(target);
      else if (Math.abs(target - stage) > 1.3) stage = target;
      else stage += (target - stage) * ease(7);

      pointer.x += (pointer.targetX - pointer.x) * ease(6);
      pointer.y += (pointer.targetY - pointer.y) * ease(6);
      pointer.push += (pointer.active - pointer.push) * ease(3);

      let from = Math.min(NAME - 1, Math.floor(stage));
      let to = from + 1;
      let mix = stage - from;
      if (intro < 1) {
        // On arrival the knot unravels into the portrait.
        intro = Math.min(1, intro + Math.min(elapsed, 0.5) / 2.2);
        if (stage < 0.02) {
          from = FUSION;
          to = PORTRAIT;
          mix = 1 - Math.pow(1 - intro, 2.2);
        }
      }

      bind(from, attributes.a, attributes.ca);
      bind(to, attributes.b, attributes.cb);
      gl.uniform1f(uniform.m, mix);
      gl.uniform1f(uniform.t, clock);
      gl.uniform1f(uniform.asp, aspect);
      gl.uniform1f(uniform.px, pointSize);
      gl.uniform1f(uniform.ka, from);
      gl.uniform1f(uniform.kb, to);
      gl.uniform1f(uniform.depth, reducedMotion ? 0 : 1);
      gl.uniform1f(uniform.push, pointer.push);
      gl.uniform3fv(uniform.pa, placement(from));
      gl.uniform3fv(uniform.pb, placement(to));
      gl.uniform2f(uniform.mouse, pointer.x, pointer.y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    };

    const onScreen = () =>
      !document.hidden &&
      windows.some((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return bottom > 0 && top < innerHeight;
      });
    const loop = (now: number) => {
      running = onScreen();
      if (!running) return;
      draw(now);
      // With reduced motion, only redraw in response to scrolling or resizing.
      if (reducedMotion) running = false;
      else frame = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (running || !onScreen()) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    addEventListener("resize", () => { resize(); wake(); }, { signal });
    addEventListener("scroll", wake, { signal, passive: true });
    document.addEventListener("visibilitychange", wake, { signal });
    if (!reducedMotion) {
      addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch") return;
          pointer.active = 1;
          pointer.targetX = (event.clientX / innerWidth) * 2 - 1;
          pointer.targetY = 1 - (event.clientY / innerHeight) * 2;
        },
        { signal, passive: true },
      );
    }

    // Paint once straight away, so the hero is never blank while frames are throttled.
    resize();
    draw(last);
    wake();

    const prepare = (k: number) => {
      if (signal.aborted || k >= builders.length) return;
      shape(k);
      setTimeout(prepare, 30, k + 1);
    };
    setTimeout(prepare, 30, 0);
  };

  run().catch(giveUp);
  return dispose;
}
