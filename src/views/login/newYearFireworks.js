// 复用 2027 短片在露台这一幕的粒子轨迹。时间从正片第 10.75 秒起算。
const { sin, cos, exp, sqrt, PI } = Math
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const colors = [
  ['255,145,50', '255,210,123'], ['255,67,82', '255,160,141'],
  ['255,176,197', '255,238,216'], ['255,222,169', '255,250,222'],
  ['255,109,55', '255,191,112'], ['195,180,255', '255,229,249']
]

// 绽放时间、中心、半径、主色、副色、粒子数、垂落系数。包括交接时仍有余烬的烟花。
const film = [
  [1.75, 1183, 190, 192, 2, 0, 97, 0.58],
  [2.11, 1538, 350, 224, 0, 3, 115, 1.02],
  [2.31, 365, 195, 106, 1, 3, 76, 0.4],
  [2.59, 1650, 133, 116, 5, 3, 52, 0.14],
  [2.74, 1197, 468, 122, 4, 2, 53, 0.56],
  [3.08, 622, 73, 86, 0, 2, 63, 0.78],
  [3.24, 1237, 265, 216, 1, 0, 128, 0.86],
  [3.47, 1628, 298, 171, 2, 0, 84, 0.7],
  [3.57, 370, 130, 123, 0, 3, 70, 0.55],
  [3.79, 1151, 444, 128, 2, 1, 58, 0.35],
  [3.67, 1428, 232, 264, 0, 3, 121, 1],
  [3.70, 1614, 520, 108, 1, 2, 58, 0.46],
  [3.97, 509, 85, 84, 2, 3, 48, 0.22]
]

// 片尾之后只在两侧上空间歇绽放。每朵独立计时，跨周期时保留尾迹。
const ambient = [
  [5.15, 1180, 182, 154, 1, 0, 76, 0.54], [5.94, 1660, 327, 142, 3, 0, 68, 0.6],
  [6.65, 384, 160, 114, 3, 2, 55, 0.37], [7.45, 1390, 183, 193, 0, 3, 95, 0.92],
  [8.90, 1116, 358, 108, 5, 2, 54, 0.28], [9.70, 1620, 196, 162, 1, 3, 78, 0.55],
  [10.95, 489, 111, 81, 0, 2, 48, 0.31], [11.7, 1210, 172, 173, 3, 0, 87, 0.7],
  [12.75, 1700, 392, 102, 0, 2, 53, 0.28], [13.85, 358, 212, 110, 1, 3, 55, 0.45],
  [15, 1582, 142, 133, 5, 3, 66, 0.58], [15.80, 1125, 290, 115, 0, 3, 56, 0.42],
  [17.32, 1430, 232, 246, 0, 3, 106, 1], [17.84, 370, 130, 122, 0, 3, 66, 0.48]
]

export function sequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function makeShell([time, x, y, r, primary, secondary, count, willow], roll) {
  const speed = 0.67 + 0.43 * sqrt(r / 285)
  const drift = (roll() - 0.48) * 0.07
  const rocket = (roll() - 0.5) * 174
  const rise = 0.54 + roll() * 0.31
  const rays = []
  // 保持与离线渲染相同的取样顺序，确保每粒火星都能接上视频中的位置和速度。
  for (let j = 0; j < count; j++) {
    const theta = j * 2.399963 + (roll() - 0.5) * 0.083
    const depth = 1 - 2 * (j + 0.5) / count
    const distance = r * sqrt(1 - depth * depth) * (0.8 + roll() * 0.27) * (j % 7 === 0 ? 0.59 : 1)
    const color = j % 7 === 0 || roll() < 0.22 ? secondary : primary
    const phase = roll() * 2 * PI
    const delay = roll() * 0.048
    const life = 0.58 + 0.46 * roll() + 0.52 * willow
    const ash = []
    if (roll() < 0.2 + 0.59 * willow) {
      for (let k = 0; k < 13 + 14 * willow; k++) {
        ash.push([0.03 + roll() * 0.86, (roll() - 0.5) * 10, (roll() - 0.58) * 11, roll() * 2 * PI, 0.44 + roll() * 0.55])
      }
    }
    const frequency = 1.2 + roll() * 3.2
    const power = 0.47 + roll() * 0.54
    const gravity = 0.22 + 0.11 * roll() + 0.08 * willow
    const curl = (roll() - 0.5) * 0.12
    roll() // 原片预留的落速采样
    const drag = 2.39 + roll() * 0.68
    const dx = cos(theta) * distance, dy = sin(theta) * distance
    rays.push({
      color, phase, delay, life, ash, frequency, power, dx, dy, gravity,
      atX: t => x + dx * (1 - exp(-t * drag)) + (r * drift + dy * curl) * t * t,
      atY: t => y + dy * (1 - exp(-t * drag)) + r * gravity * t * t
    })
  }
  return { time, x, y, r, primary, willow, speed, rocket, rise, rays }
}

function sprite(hue, broad) {
  const canvas = document.createElement('canvas')
  const size = broad ? 144 : 48
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  const stops = broad
    ? [[0, 0.93], [0.17, 0.78], [0.38, 0.48], [0.6, 0.19], [0.85, 0.024], [1, 0]]
    : [[0, 1, 2], [0.076, 1, 2], [0.13, 0.98, 1], [0.22, 0.58], [0.4, 0.21], [0.58, 0.086], [0.8, 0.02], [1, 0]]
  for (const [offset, alpha, tint = 0] of stops) {
    const rgb = tint === 2 ? '255,250,215' : hue[tint]
    gradient.addColorStop(offset, `rgba(${rgb},${alpha})`)
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return canvas
}

function paintShell(ctx, flare, shell, age) {
  const { x, y, r, primary, willow, rocket, rise, rays } = shell
  const dim = Math.min(1, r / 150), scale = sqrt(r / 225)
  if (age < 0.25) {
    const y0 = 705 + 25 * cos(x), progress = clamp(1 + age / rise)
    const trail = 1 - smooth(age / 0.25)
    for (let j = 0; j < 38; j++) {
      const part = j / 38, u = 1 - progress + 0.38 * part
      if (u > 1) break
      const px = x + rocket * u + 2.8 * sin(7 * u), py = y + (y0 - y) * (0.6 * u + 0.4 * u * u)
      const glow = (1 - part) ** 1.6 * trail
      flare(px + 2.9 * part * sin(j * 2), py + 1.4 * part, 6 * scale, 0, 0.84 * glow)
      if (j % 3 === 0) flare(px, py, 13 * scale, 4, 0.19 * glow, true)
      if (j === 0) {
        flare(px, py, 23 * scale, 0, trail)
        flare(px, py, 60 * scale, 4, 0.19 * trail, true)
      }
    }
  }
  if (age < 0) return
  const bloom = exp(-5.2 * age), life = clamp(1 - age / 1.7)
  flare(x, y, r * (0.93 + 0.34 * age), primary, dim * (0.27 * bloom + 0.105 * life), true)
  for (let k = 0; k < 5; k++) {
    const phase = 13 * x + k * 2.4, delta = (1 - exp(-2.3 * age)) * r * 0.43
    flare(x + delta * cos(phase), y + delta * sin(phase) + r * 0.08 * age * age, r * 0.58, primary, 0.052 * life * dim, true)
  }
  flare(x, y, r * 0.32, 4, 0.46 * bloom, true)
  flare(x, y, r * 0.57, 0, 0.96 * exp(-14 * age))
  for (const ray of rays) {
    const { dx, dy, color, phase, frequency, delay, life, ash, power, gravity, atX, atY } = ray
    const u = age - delay
    if (u <= 0 || u > life + 0.3) continue
    const fade = (1 - smooth((u - life * 0.53) / (0.47 * life))) * power
    const flicker = 0.45 + 0.55 * (0.5 + 0.5 * cos(phase + u * 21 * frequency)) ** 2
    const brightness = fade * ((1 - smooth((u - 0.18) / 0.33)) * (1 - flicker) + flicker)
    const start = Math.max(0.012, u - (0.175 + 0.35 * willow + 0.188 * power))
    if (brightness > 0.012 && start < u) {
      const step = (u - start) / 4
      for (let m = 0; m < 4; m++) {
        const a = start + step * m, b = a + step, mid = (a + b) / 2
        ctx.strokeStyle = `rgb(${colors[color][m >= 3 ? 1 : 0]})`
        ctx.lineWidth = (0.62 + 0.42 * m) * scale * (0.56 + 0.52 * power)
        ctx.globalAlpha = Math.min(1, brightness * dim * (0.18 + 0.222 * m))
        ctx.beginPath()
        ctx.moveTo(atX(a), atY(a))
        ctx.quadraticCurveTo(atX(mid), atY(mid), atX(b), atY(b))
        ctx.stroke()
      }
      flare(atX(u), atY(u), (6 + 6 * power) * scale, color, 1.43 * brightness * dim * (0.43 + 0.57 * smooth(u / 0.24)))
      if (power > 0.79) flare(atX(u), atY(u), 22 * scale, color, 0.28 * brightness * dim, true)
    }
    for (const [q, kx, ky, ph, h] of ash) {
      const d = u - q
      if (d < 0 || d > h * 0.64 || q > life * 0.92) continue
      const blink = 0.11 + 0.89 * (0.5 + 0.5 * sin(ph + d * 31)) ** 4
      const glow = (1 - d / (h * 0.64)) * blink * dim * power
      if (glow < 0.065) continue
      const px = atX(q) + kx * d + dx * d * 0.12
      const py = atY(q) + ky * d + r * gravity * d * (2 * q + d) * 0.7 + dy * d * 0.12
      flare(px, py, (2.7 + 4 * h) * scale, ph < 2 ? color : 0, glow * 1.38)
    }
  }
}

export function createFireworks(ctx) {
  const roll = sequence(2802223169) // 原片第 1.75 秒这组烟花之前的随机数状态
  const opening = film.map(spec => makeShell(spec, roll))
  const ongoing = ambient.map(spec => makeShell(spec, roll))
  const lights = colors.map(hue => [sprite(hue, false), sprite(hue, true)])
  function flare(x, y, r, color, alpha, broad = false) {
    if (alpha <= 0.008) return
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.drawImage(lights[color][broad ? 1 : 0], x - r, y - r, 2 * r, 2 * r)
  }
  // 避开左右建筑的轮廓。
  const sky = new Path2D()
  sky.moveTo(70, 0)
  sky.quadraticCurveTo(280, 187, 272, 401)
  sky.lineTo(254, 719)
  sky.lineTo(1720, 719)
  sky.lineTo(1724, 405)
  sky.lineTo(1776, 342)
  sky.lineTo(1815, 219)
  sky.lineTo(1821, 0)
  sky.closePath()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = ctx.lineJoin = 'round'
  return time => {
    ctx.clearRect(0, 0, 1920, 720)
    ctx.save()
    for (const shell of opening) {
      const age = (time - shell.time) / shell.speed
      if (age >= -shell.rise && age <= 1.8) paintShell(ctx, flare, shell, age)
    }
    for (const shell of ongoing) {
      if (time < shell.time - 1) continue
      const age = ((time - shell.time + 1) % 14 - 1) / shell.speed
      if (age >= -shell.rise && age <= 1.8) paintShell(ctx, flare, shell, age)
    }
    // 整层合成后只裁一次，避免在交接时逐颗火星裁剪建筑轮廓。
    ctx.globalCompositeOperation = 'destination-in'
    ctx.globalAlpha = 1
    ctx.fillStyle = '#fff'
    ctx.fill(sky)
    ctx.restore()
  }
}
