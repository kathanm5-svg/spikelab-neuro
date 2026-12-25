(() => {
  const Cm = 1.0, ENa = 50.0, EK = -77.0, EL = -54.387;

  const alphaM = (V) => Math.abs(V + 40) < 1e-4 ? 1.0 : (0.1 * (V + 40)) / (1 - Math.exp(-(V + 40) / 10));
  const betaM  = (V) => 4.0 * Math.exp(-(V + 65) / 18);
  const alphaH = (V) => 0.07 * Math.exp(-(V + 65) / 20);
  const betaH  = (V) => 1.0 / (1 + Math.exp(-(V + 35) / 10));
  const alphaN = (V) => Math.abs(V + 55) < 1e-4 ? 0.1 : (0.01 * (V + 55)) / (1 - Math.exp(-(V + 55) / 10));
  const betaN  = (V) => 0.125 * Math.exp(-(V + 65) / 80);

  function simulateHH(Iext, gNa, gK, gL) {
    let V = -65.0;
    let m = alphaM(V) / (alphaM(V) + betaM(V));
    let h = alphaH(V) / (alphaH(V) + betaH(V));
    let n = alphaN(V) / (alphaN(V) + betaN(V));

    const dt = 0.05;
    const steps = 1000; // 50 ms
    const trace = [];

    function deriv(v, mv, hv, nv, t) {
      const I = t >= 5 && t <= 45 ? Iext : 0;
      const dV = (I - gNa * mv * mv * mv * hv * (v - ENa) - gK * nv * nv * nv * nv * (v - EK) - gL * (v - EL)) / Cm;
      const dm = alphaM(v) * (1 - mv) - betaM(v) * mv;
      const dh = alphaH(v) * (1 - hv) - betaH(v) * hv;
      const dn = alphaN(v) * (1 - nv) - betaN(v) * nv;
      return [dV, dm, dh, dn];
    }

    let spikes = 0, above = false, vmax = -80;
    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      trace.push([t, V]);
      if (V > vmax) vmax = V;
      if (!above && V > 0) { spikes++; above = true; }
      else if (above && V < -10) { above = false; }

      const k1 = deriv(V, m, h, n, t);
      const k2 = deriv(V + 0.5 * dt * k1[0], m + 0.5 * dt * k1[1], h + 0.5 * dt * k1[2], n + 0.5 * dt * k1[3], t + 0.5 * dt);
      const k3 = deriv(V + 0.5 * dt * k2[0], m + 0.5 * dt * k2[1], h + 0.5 * dt * k2[2], n + 0.5 * dt * k2[3], t + 0.5 * dt);
      const k4 = deriv(V + dt * k3[0], m + dt * k3[1], h + dt * k3[2], n + dt * k3[3], t + dt);

      V += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      m += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      h += (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      n += (dt / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    }
    return { trace, spikes, vmax };
  }

  function drawScope(trace) {
    const c = document.getElementById("scopeCanvas");
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height, padL = 48, padR = 16, padT = 18, padB = 32;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "#1d2944";
    for (let v = -80; v <= 40; v += 20) {
      const y = h - padB - ((v + 90) / 140) * (h - padT - padB);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillStyle = "#93a7cc"; ctx.font = "10px sans-serif";
      ctx.fillText(`${v} mV`, 6, y + 3);
    }

    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    trace.forEach(([t, v], idx) => {
      const x = padL + (t / 50) * (w - padL - padR);
      const y = h - padB - ((Math.max(-90, Math.min(50, v)) + 90) / 140) * (h - padT - padB);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.fillStyle = "#93a7cc";
    ctx.fillText("Time (0 – 50 ms · Current pulse 5–45 ms)", w / 2 - 90, h - 10);
  }

  function drawSTDP() {
    const c = document.getElementById("stdpCanvas");
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height, padL = 44, padR = 16, padT = 20, padB = 34;
    ctx.clearRect(0, 0, w, h);

    const cx = padL + (w - padL - padR) / 2;
    const cy = padT + (h - padT - padB) / 2;
    ctx.strokeStyle = "#334155";
    ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy); ctx.moveTo(cx, padT); ctx.lineTo(cx, h - padB); ctx.stroke();

    // LTP (dt > 0)
    ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let dt = 1; dt <= 50; dt++) {
      const dw = Math.exp(-dt / 18);
      const x = cx + (dt / 50) * ((w - padL - padR) / 2);
      const y = cy - dw * ((h - padT - padB) / 2 - 8);
      if (dt === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // LTD (dt < 0)
    ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let dt = -50; dt <= -1; dt++) {
      const dw = -0.85 * Math.exp(dt / 20);
      const x = cx + (dt / 50) * ((w - padL - padR) / 2);
      const y = cy - dw * ((h - padT - padB) / 2 - 8);
      if (dt === -50) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = "#34d399"; ctx.font = "bold 11px sans-serif"; ctx.fillText("LTP (+Δw)", cx + 16, padT + 14);
    ctx.fillStyle = "#f472b6"; ctx.fillText("LTD (-Δw)", padL + 12, h - padB - 8);
    ctx.fillStyle = "#93a7cc"; ctx.font = "10px sans-serif"; ctx.fillText("Δt = t_post - t_pre (-50 to +50 ms)", w / 2 - 75, h - 10);
  }

  function render() {
    const I = Number(document.getElementById("sI").value);
    const gNa = Number(document.getElementById("sNa").value);
    const gK = Number(document.getElementById("sK").value);
    const gL = Number(document.getElementById("sL").value);
    document.getElementById("vI").textContent = `${I.toFixed(1)} μA/cm²`;
    document.getElementById("vNa").textContent = `${gNa} mS/cm²`;
    document.getElementById("vK").textContent = `${gK} mS/cm²`;
    document.getElementById("vL").textContent = `${gL.toFixed(2)} mS/cm²`;

    const res = simulateHH(I, gNa, gK, gL);
    document.getElementById("kSpikes").textContent = String(res.spikes);
    document.getElementById("kVmax").textContent = `${res.vmax.toFixed(1)} mV`;
    document.getElementById("kHz").textContent = `${Math.round(res.spikes / 0.04)} Hz`;
    document.getElementById("kState").textContent =
      res.spikes >= 2 ? "Tonic Spiking" : res.spikes === 1 ? "Single Spike" : "Subthreshold / Blocked";
    drawScope(res.trace);
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.preset;
      if (p === "healthy") { sI.value = 12; sNa.value = 120; sK.value = 36; sL.value = 0.3; }
      else if (p === "ttx") { sI.value = 12; sNa.value = 25; sK.value = 36; sL.value = 0.3; }
      else if (p === "ms") { sI.value = 12; sNa.value = 100; sK.value = 36; sL.value = 2.4; }
      render();
    });
  });

  ["sI", "sNa", "sK", "sL"].forEach((id) => document.getElementById(id).addEventListener("input", render));
  drawSTDP();
  render();
})();
