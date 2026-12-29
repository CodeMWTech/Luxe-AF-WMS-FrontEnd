import terraceUrl from '@/assets/images/new-year-2027-terrace.webp'
import { createFireworks, sequence } from './newYearFireworks'

const { sin, cos, PI } = Math
const SCENE_START = 10.75
const FILM_END = 15
// 在正片最后一秒提前画好同一时刻的画面，交接完再脱离视频时钟。
const PREPARE = 14.05
const BLEND_IN = 14.4
const BLEND_OUT = 14.9
// 烟花层和 1280 × 720 的视频保持同一像素密度。底图、题字和水面仍用原始分辨率。
const SKY_SCALE = 1280 / 1920

function ripple(ctx, plate, sky, t) {
  for (let i = 0; i < 146; i += 2) {
    const wave = sin(i * 0.22 + t * 1.72) + 0.49 * cos(2 * i - t * 1.37) + 0.36 * sin(0.53 * i + t * 3.4)
    const y = 934 + i
    const dx = 2.27 * wave
    ctx.drawImage(plate, 491 + dx, y + wave * 0.61, 1212, 2, 491, y, 1212, 2)
    ctx.globalAlpha = 0.065 + 0.024 * sin(i * 1.5 + 1.4 * t)
    ctx.globalCompositeOperation = 'lighter'
    const sx = (491 + dx * 3) * SKY_SCALE
    const sy = (742 - i * 4.1 + 31 * wave) * SKY_SCALE
    ctx.drawImage(sky, sx, sy, 1212 * SKY_SCALE, 7 * SKY_SCALE, 491, y, 1212, 2)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }
}

function glint(ctx, x, y, radius, angle) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(radius, radius * 1.3)
  ctx.fillStyle = '#fff6d4'
  ctx.beginPath()
  ctx.moveTo(0, -1)
  for (let j = 0; j < 4; j++) {
    ctx.quadraticCurveTo(0.045, -0.045, 1, 0)
    ctx.rotate(PI / 2)
  }
  ctx.fill()
  ctx.restore()
}

function glowTile(color) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const ctx = tile.getContext('2d')
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [stop, alpha] of [[0, 'ff'], [0.09, 'c9'], [0.29, '6c'], [0.61, '22'], [1, '00']]) {
    glow.addColorStop(stop, color + alpha)
  }
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 128, 128)
  return tile
}

function createTwinkles(ctx) {
  const roll = sequence(1632974317) // 与正片的星空使用同一组采样
  const stars = Array.from({ length: 630 }, () => [roll(), roll(), roll(), roll(), roll()])
  const warm = glowTile('#ff9e35')
  const lamps = [[114, 968], [354, 969], [1840, 232], [217, 225], [1398, 712], [1048, 798], [1357, 810], [1281, 853], [1540, 799]]
  const highlights = [[985, 509, 3.75, 23], [852, 154, 4.12, 12]]
  return (t, u) => {
    ctx.fillStyle = '#ffdf97'
    for (const [x, y, size, phase, rate] of stars) {
      const px = x * 1510 + 242, py = y * 710
      const power = (0.5 + 0.5 * sin(phase * 16 + u * (1.41 + 3 * rate))) ** 3
      ctx.globalAlpha = 0.06 + power * 0.75
      ctx.beginPath()
      ctx.arc(px, py, 0.36 + size * 1.25, 0, 2 * PI)
      ctx.fill()
      if (rate < 0.13) glint(ctx, px, py, (2 + 4.8 * power) * size, 0.2 * sin(t))
    }
    for (const [x, y] of lamps) {
      ctx.globalAlpha = 0.21 + 0.086 * sin(t * 3.7 + x) + 0.035 * cos(t * 11 + y)
      ctx.drawImage(warm, x - 87, y - 108, 174, 216)
    }
    for (const [x, y, at, r] of highlights) {
      const pulse = Math.exp(-0.5 * ((u - at) / 0.167) ** 2)
      if (pulse < 0.005) continue
      ctx.globalAlpha = pulse * 0.37
      ctx.drawImage(warm, x - 103, y - 75, 206, 150)
      ctx.globalAlpha = pulse * 0.73
      ctx.drawImage(warm, x - 133, y - 4, 266, 8)
      ctx.globalAlpha = pulse
      glint(ctx, x, y, r * (0.4 + 0.6 * pulse), 0.38 * u)
    }
    ctx.fillStyle = '#ffdc79'
    for (let i = 0; i < 150; i++) {
      const [a, b, k, j, h] = stars[i]
      const progress = (a + u * (0.043 + 0.066 * k)) % 1
      const x = b * 1920 + 35 * sin(u + j * 21), y = 1080 * (1 - progress)
      const alpha = (0.5 + 0.5 * cos(5 * t + k * 24)) * sin(progress * PI) * 0.72
      const r = h * 17 + 5
      ctx.globalAlpha = alpha * 0.37
      ctx.drawImage(warm, x - r, y - r, 2 * r, 2 * r)
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(x, y, 0.83 + 1.79 * h, 0, 2 * PI)
      ctx.fill()
    }
  }
}

// 从片尾底图一次性提取金字的笔画，避免换电脑后因字体不同而错位。
function createLetterLight(plate) {
  const left = 264, top = 86, width = 864, height = 640
  function layer() {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas.getContext('2d')
  }

  const letters = layer()
  letters.drawImage(plate, left, top, width, height, 0, 0, width, height)
  const pixels = letters.getImageData(0, 0, width, height)
  const rgba = pixels.data
  for (let i = 0; i < rgba.length; i += 4) {
    const y = top + Math.floor(i / (4 * width))
    const strength = y < 195 || y > 610 ? 0.54 : 1
    const gold = Math.min(rgba[i] - 106, rgba[i + 1] - 68)
    rgba[i + 3] = strength * Math.min(255, Math.max(0, gold * 2.35))
    rgba[i] = 255
    rgba[i + 1] = 238
    rgba[i + 2] = 193
  }
  letters.putImageData(pixels, 0, 0)

  // 近边缘和远处的光晕预先合成。字内保留原来的金属渐变。
  const halo = layer()
  for (const blur of [17, 5]) {
    halo.filter = `blur(${blur}px)`
    halo.drawImage(letters.canvas, 0, 0)
  }
  halo.filter = 'none'
  halo.globalCompositeOperation = 'source-in'
  halo.fillStyle = '#ffab49'
  halo.fillRect(0, 0, width, height)
  halo.globalCompositeOperation = 'destination-out'
  halo.globalAlpha = 0.91
  halo.drawImage(letters.canvas, 0, 0)

  const shine = layer()
  return (ctx, time) => {
    const breath = (1 - cos(time * PI * 2 / 4.8)) / 2
    ctx.globalAlpha = 0.13 * Math.min(1, time / 0.65) + 0.56 * breath
    ctx.drawImage(halo.canvas, left, top)
    ctx.globalAlpha = 0.085 * breath
    ctx.drawImage(letters.canvas, left, top)

    // 斜向高光只沿笔画移动，经过题字后停留一段时间。
    const phase = (time % 7.6) / 3.9
    if (phase >= 1) return
    const x = -170 + (width + 570) * phase
    const band = shine.createLinearGradient(x - 118, 0, x + 118, 76)
    band.addColorStop(0, 'transparent')
    band.addColorStop(0.36, 'rgba(255,255,255,0.26)')
    band.addColorStop(0.50, 'white')
    band.addColorStop(0.64, 'rgba(255,255,255,0.26)')
    band.addColorStop(1, 'transparent')
    shine.globalCompositeOperation = 'copy'
    shine.drawImage(letters.canvas, 0, 0)
    shine.globalCompositeOperation = 'destination-in'
    shine.fillStyle = band
    shine.fillRect(0, 0, width, height)
    ctx.globalAlpha = 0.65
    ctx.drawImage(shine.canvas, left, top)
  }
}

function createScene(ctx, plate) {
  const sky = document.createElement('canvas')
  sky.width = 1920 * SKY_SCALE
  sky.height = 720 * SKY_SCALE
  const layer = sky.getContext('2d')
  layer.scale(SKY_SCALE, SKY_SCALE)
  const fireworks = createFireworks(layer)
  const twinkles = createTwinkles(ctx)
  const letters = createLetterLight(plate)
  // 原片先绘制烟花，再压暗题字背后的天空。底图已经含有题字，仅对烟花做同样的衰减。
  const mask = glowTile('#000000')
  return t => {
    const u = t - SCENE_START
    fireworks(u)
    ctx.drawImage(plate, 0, 0)
    ripple(ctx, plate, sky, u)
    layer.save()
    layer.globalCompositeOperation = 'destination-out'
    layer.globalAlpha = 0.62
    layer.drawImage(mask, 118, -39, 1160, 820)
    layer.restore()
    ctx.drawImage(sky, 0, 0, 1920, 720)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    twinkles(t, u)
    if (t > FILM_END) letters(ctx, t - FILM_END)
    ctx.restore()
  }
}

export function startFinale(canvas, video) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const plate = new Image()
  let paint
  let videoFrame = 0
  let frame = 0
  let live = false
  let time = 0
  let last = 0

  function cancel() {
    if (videoFrame) video.cancelVideoFrameCallback(videoFrame)
    cancelAnimationFrame(frame)
    videoFrame = frame = 0
  }

  function animate(now) {
    frame = requestAnimationFrame(animate)
    // 两个回调的刷新时刻可能相差半帧，刚交接时先跟随屏幕刷新，再稳定到短片的 30 fps。
    const interval = time < FILM_END + 0.1 ? 1000 / 60 : 1000 / 30
    if (now - last < interval - 1) return
    time += Math.min(100, now - last) / 1000
    last = now
    paint(time)
  }

  // 淡入完成后沿用这一帧的时间。ended 只为跳过、解码慢等情况兜底，不能重置时钟。
  function continueScene(t, now) {
    cancel()
    time = t
    last = now
    live = true
    paint(time)
    canvas.classList.add('ready')
    canvas.style.removeProperty('opacity')
    frame = requestAnimationFrame(animate)
  }

  function sync(now, metadata) {
    videoFrame = frame = 0
    const t = metadata?.mediaTime ?? video.currentTime
    if (t >= BLEND_OUT || video.ended) {
      continueScene(t, now)
      return
    }
    if (t >= BLEND_IN) {
      paint(t)
      const progress = (t - BLEND_IN) / (BLEND_OUT - BLEND_IN)
      canvas.style.opacity = String(progress * progress * (3 - 2 * progress))
    }
    // 取浏览器实际呈现的视频帧时间，防止两层烟花在淡入时错位。
    if (video.requestVideoFrameCallback) videoFrame = video.requestVideoFrameCallback(sync)
    else frame = requestAnimationFrame(sync)
  }

  function update() {
    if (!paint || document.hidden || motion.matches || (live && frame)) return
    if (live || video.ended || (video.paused && video.currentTime >= BLEND_OUT)) {
      continueScene(live ? time : FILM_END, performance.now())
    } else if (!frame && !videoFrame && video.currentTime >= PREPARE) {
      // 提前预热画布和粒子贴图，首次可见时不再解码或创建资源。
      if (video.currentTime < BLEND_IN) paint(SCENE_START)
      sync(performance.now())
    }
  }

  function resume() {
    cancel()
    if (motion.matches && !live) canvas.style.removeProperty('opacity')
    update()
  }

  function reset() {
    cancel()
    live = false
    canvas.classList.remove('ready')
    canvas.style.removeProperty('opacity')
  }

  plate.onload = () => {
    paint = createScene(ctx, plate)
    update()
  }
  plate.src = terraceUrl
  document.addEventListener('visibilitychange', resume)
  motion.addEventListener('change', resume)
  return {
    update,
    reset,
    dispose() {
      cancel()
      plate.onload = null
      document.removeEventListener('visibilitychange', resume)
      motion.removeEventListener('change', resume)
    }
  }
}
