# SpikeLab — Hodgkin–Huxley RK4 Action Potential & STDP Plasticity Simulator

> **NeuroQuest · Computational Neuroscience Prototype**  
> **Live Demo:** https://spikelab-neuro.vercel.app

Browser oscilloscope solving the classical **4-variable Hodgkin–Huxley (1952) ODEs** (`V, m, h, n`) via **4th-order Runge–Kutta (RK4)** integration to explore ion-channel pharmacology (TTX `Na⁺` block), MS demyelination (elevated leak conductance `g_L`), and Hebbian **STDP** synaptic plasticity.

## Screenshots
- [01_healthy_spiking.png](screenshots/01_healthy_spiking.png)
- [02_demyelination_ms.png](screenshots/02_demyelination_ms.png)

## Quick Start (Zero Dependencies)
Open `index.html` directly in any modern browser, or serve locally:
```bash
python -m http.server 8088
```

## References & AI Disclosure
- Hodgkin & Huxley (1952), *J. Physiol.*; Bi & Poo (1998), *J. Neurosci.*
- Educational computational model only (no human/animal testing or clinical diagnostics). AI coding assistance (Antigravity / Gemini) helped scaffold the HTML5/JS oscilloscope.
