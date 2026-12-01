const si = require('systeminformation');

const clip = (s, n) => String(s || '').trim().slice(0, n);

async function detectHardware(nativeDisplay) {
  const [cpu, graphics, mem, battery] = await Promise.all([si.cpu(), si.graphics(), si.mem(), si.battery()]);

  const gpus = (graphics.controllers || []).filter((c) => c.model);
  const gpu = gpus.sort((a, b) => (b.vram || 0) - (a.vram || 0))[0] || {};
  const display = (graphics.displays || []).find((d) => d.main) || (graphics.displays || [])[0] || {};

  const cores = cpu.physicalCores || cpu.cores || 1;
  return {
    form_factor: battery && battery.hasBattery ? 'laptop' : 'desktop',
    cpu_model: clip(`${cpu.manufacturer || ''} ${cpu.brand || ''}`, 120) || 'CPU inconnu',
    cpu_cores: cores,
    cpu_threads: Math.max(cpu.cores || cores, cores),
    cpu_ghz: Number(cpu.speedMax || cpu.speed || 1),
    gpu_model: clip(gpu.model, 120) || 'GPU inconnu',
    gpu_vram_mb: Math.max(0, Math.round(gpu.vram || 0)),
    ram_gb: Math.max(1, Math.round(mem.total / 1024 ** 3)),
    screen_width: (nativeDisplay && nativeDisplay.width) || display.resolutionX || 1920,
    screen_height: (nativeDisplay && nativeDisplay.height) || display.resolutionY || 1080,
    refresh_hz: Math.round((nativeDisplay && nativeDisplay.hz) || display.currentRefreshRate || 60),
  };
}

module.exports = { detectHardware };
