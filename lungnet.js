/* LungNet: a small convolutional neural network written from scratch (no libraries).
   The same file trains in Node (train/train_lung.js) and runs in the app, so preprocessing and
   prediction are identical in both places.

   Input: chest X-ray resized to 64x64 grayscale
   conv 3x3 x8  -> ReLU -> maxpool 2x2   (32x32x8)
   conv 3x3 x16 -> ReLU -> maxpool 2x2   (16x16x16)
   conv 3x3 x32 -> ReLU -> maxpool 2x2   (8x8x32 = 2048)
   dense 64 -> ReLU (dropout while training)
   dense 5  -> softmax                    */
const LUNG = (() => {
  const S = 64;
  const CLASSES = ["Bacterial Pneumonia", "COVID-19", "Normal", "Tuberculosis", "Viral Pneumonia"];
  const FOLDERS = ["Bacterial Pneumonia", "Corona Virus Disease", "Normal", "Tuberculosis", "Viral Pneumonia"];
  const LAYERS = [
    { type: "conv", C: 1, O: 8, N: 64 }, { type: "pool", C: 8, N: 64 },
    { type: "conv", C: 8, O: 16, N: 32 }, { type: "pool", C: 16, N: 32 },
    { type: "conv", C: 16, O: 32, N: 16 }, { type: "pool", C: 32, N: 16 },
    { type: "dense", I: 2048, O: 64, relu: true },
    { type: "dense", I: 64, O: 5, relu: false },
  ];
  // Parameter layout: every weight and bias lives in one Float32Array
  let nParams = 0;
  for (const L of LAYERS) {
    if (L.type === "conv") { L.w = nParams; nParams += L.O * L.C * 9; L.b = nParams; nParams += L.O; L.fanIn = L.C * 9; }
    if (L.type === "dense") { L.w = nParams; nParams += L.O * L.I; L.b = nParams; nParams += L.O; L.fanIn = L.I; }
  }

  function initParams(rand) {
    const P = new Float32Array(nParams);
    const gauss = () => { let u = 0, v = 0; while (!u) u = rand(); v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    for (const L of LAYERS) if (L.type !== "pool") {
      const std = Math.sqrt(2 / L.fanIn), n = L.b - L.w;
      for (let i = 0; i < n; i++) P[L.w + i] = gauss() * std;
    }
    return P;
  }

  // ---- Preprocessing: any size RGBA/RGB/gray pixels -> 64x64 grayscale bytes ----
  // Crops the centre square first. Without this, square and wide images get stretched differently, and in this
  // dataset every TB image is square, so a model could learn "square = TB" instead of looking at the lungs.
  function toGray64(px, w, h, channels) {
    const side = Math.min(w, h), x0 = Math.floor((w - side) / 2), y0 = Math.floor((h - side) / 2);
    const sum = new Float64Array(S * S), cnt = new Float64Array(S * S);
    for (let y = 0; y < side; y++) {
      const oy = Math.min(S - 1, Math.floor(y * S / side));
      for (let x = 0; x < side; x++) {
        const ox = Math.min(S - 1, Math.floor(x * S / side)), i = ((y + y0) * w + x + x0) * channels;
        const g = channels >= 3 ? (px[i] + px[i + 1] + px[i + 2]) / 3 : px[i];
        sum[oy * S + ox] += g; cnt[oy * S + ox]++;
      }
    }
    const out = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) {
      if (cnt[i]) out[i] = Math.round(sum[i] / cnt[i]);
      else { const y = Math.floor(i / S), x = i % S; const sy = y0 + Math.min(side - 1, Math.floor((y + .5) * side / S)), sx = x0 + Math.min(side - 1, Math.floor((x + .5) * side / S)); const j = (sy * w + sx) * channels; out[i] = channels >= 3 ? Math.round((px[j] + px[j + 1] + px[j + 2]) / 3) : px[j]; }
    }
    return out;
  }
  // 64x64 bytes -> network input. Optional shift / contrast jitter for training. Each image is standardized
  // (mean 0, std 1) so differences in exposure between hospitals matter less.
  function toInput(bytes, out, aug) {
    const dx = aug ? aug.dx : 0, dy = aug ? aug.dy : 0, gain = aug ? aug.gain : 1;
    let m = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const sy = Math.min(S - 1, Math.max(0, y - dy)), sx = Math.min(S - 1, Math.max(0, x - dx));
      const v = (bytes[sy * S + sx] / 255) * gain; out[y * S + x] = v; m += v;
    }
    m /= S * S; let s = 0;
    for (let i = 0; i < S * S; i++) { out[i] -= m; s += out[i] * out[i]; }
    s = Math.sqrt(s / (S * S)) + 1e-3;
    for (let i = 0; i < S * S; i++) out[i] /= s;
    return out;
  }

  // ---- Layer math ----
  function convF(inp, C, O, N, P, wo, bo, out) {
    const NN = N * N;
    for (let o = 0; o < O; o++) {
      const base = o * NN, bias = P[bo + o];
      for (let i = 0; i < NN; i++) out[base + i] = bias;
      for (let c = 0; c < C; c++) for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
        const wv = P[wo + ((o * C + c) * 3 + ky) * 3 + kx], dy = ky - 1, dx = kx - 1;
        const y0 = Math.max(0, -dy), y1 = Math.min(N, N - dy), x0 = Math.max(0, -dx), x1 = Math.min(N, N - dx);
        for (let y = y0; y < y1; y++) {
          const oi = base + y * N, ii = c * NN + (y + dy) * N + dx;
          for (let x = x0; x < x1; x++) out[oi + x] += wv * inp[ii + x];
        }
      }
    }
    for (let i = 0; i < O * NN; i++) if (out[i] < 0) out[i] = 0;
  }
  function convB(inp, C, O, N, P, wo, act, dOut, G, dIn) {
    const NN = N * N;
    for (let i = 0; i < O * NN; i++) if (act[i] <= 0) dOut[i] = 0;          // ReLU gradient
    if (dIn) dIn.fill(0, 0, C * NN);
    for (let o = 0; o < O; o++) {
      const base = o * NN; let sb = 0;
      for (let i = 0; i < NN; i++) sb += dOut[base + i];
      G[P.bOff(o)] += sb;
      for (let c = 0; c < C; c++) for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
        const wi = wo + ((o * C + c) * 3 + ky) * 3 + kx, wv = P.v[wi], dy = ky - 1, dx = kx - 1;
        const y0 = Math.max(0, -dy), y1 = Math.min(N, N - dy), x0 = Math.max(0, -dx), x1 = Math.min(N, N - dx);
        let s = 0;
        for (let y = y0; y < y1; y++) {
          const oi = base + y * N, ii = c * NN + (y + dy) * N + dx;
          for (let x = x0; x < x1; x++) { const d = dOut[oi + x]; s += d * inp[ii + x]; if (dIn) dIn[ii + x] += wv * d; }
        }
        G[wi] += s;
      }
    }
  }
  function poolF(inp, C, N, out, arg) {
    const M = N / 2;
    for (let c = 0; c < C; c++) for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i0 = c * N * N + 2 * y * N + 2 * x; let bi = i0, bv = inp[i0];
      for (const j of [i0 + 1, i0 + N, i0 + N + 1]) if (inp[j] > bv) { bv = inp[j]; bi = j; }
      const o = c * M * M + y * M + x; out[o] = bv; arg[o] = bi;
    }
  }
  function poolB(dOut, n, arg, dIn, nIn) { dIn.fill(0, 0, nIn); for (let i = 0; i < n; i++) dIn[arg[i]] += dOut[i]; }
  function denseF(x, I, O, P, wo, bo, relu, out) {
    for (let o = 0; o < O; o++) { let s = P[bo + o]; const r = wo + o * I; for (let i = 0; i < I; i++) s += P[r + i] * x[i]; out[o] = relu && s < 0 ? 0 : s; }
  }

  // A network instance with its own scratch buffers (one per worker / per app)
  function makeNet(P) {
    const A = LAYERS.map(L => L.type === "conv" ? new Float32Array(L.O * L.N * L.N) : L.type === "pool" ? new Float32Array(L.C * L.N * L.N / 4) : new Float32Array(L.O));
    const ARG = LAYERS.map(L => L.type === "pool" ? new Int32Array(L.C * L.N * L.N / 4) : null);
    const D = A.map(a => new Float32Array(a.length));
    const x0 = new Float32Array(S * S), mask = new Float32Array(64), probs = new Float32Array(5);
    const view = { v: P, bOff: null };

    function forward(input, train, rand) {
      let cur = input;
      LAYERS.forEach((L, k) => {
        if (L.type === "conv") convF(cur, L.C, L.O, L.N, P, L.w, L.b, A[k]);
        else if (L.type === "pool") poolF(cur, L.C, L.N, A[k], ARG[k]);
        else {
          denseF(cur, L.I, L.O, P, L.w, L.b, L.relu, A[k]);
          if (L.relu) for (let i = 0; i < L.O; i++) { mask[i] = train ? (rand() < 0.35 ? 0 : 1 / 0.65) : 1; A[k][i] *= mask[i]; }
        }
        cur = A[k];
      });
      const z = A[A.length - 1], m = Math.max(...z); let t = 0;
      for (let i = 0; i < 5; i++) { probs[i] = Math.exp(z[i] - m); t += probs[i]; }
      for (let i = 0; i < 5; i++) probs[i] /= t;
      return probs;
    }
    // Backpropagation: adds this image's gradients into G (same layout as P). Returns the loss.
    function backward(input, label, G) {
      const last = D.length - 1;
      for (let i = 0; i < 5; i++) D[last][i] = probs[i] - (i === label ? 1 : 0);
      for (let k = last; k >= 0; k--) {
        const L = LAYERS[k], inp = k === 0 ? input : A[k - 1], dIn = k === 0 ? null : D[k - 1];
        if (L.type === "dense") {
          const d = D[k];
          if (L.relu) for (let o = 0; o < L.O; o++) if (A[k][o] <= 0) d[o] = 0; else d[o] *= mask[o];
          if (dIn) dIn.fill(0, 0, L.I);
          for (let o = 0; o < L.O; o++) {
            const g = d[o]; if (!g) continue; G[L.b + o] += g; const r = L.w + o * L.I;
            for (let i = 0; i < L.I; i++) { G[r + i] += g * inp[i]; dIn[i] += P[r + i] * g; }
          }
        } else if (L.type === "pool") poolB(D[k], D[k].length, ARG[k], dIn, L.C * L.N * L.N);
        else { view.bOff = o => L.b + o; convB(inp, L.C, L.O, L.N, view, L.w, A[k], D[k], G, dIn); }
      }
      return -Math.log(Math.max(probs[label], 1e-7));
    }
    function predictBytes(bytes) { return Array.from(forward(toInput(bytes, x0), false)); }
    return { forward, backward, predictBytes, x0 };
  }

  return { S, CLASSES, FOLDERS, LAYERS, nParams, initParams, toGray64, toInput, makeNet };
})();
if (typeof module !== "undefined") module.exports = LUNG;
