// «Звездолёт»: игра на старом компьютере. Поймать пять звёзд и не задеть метеоры.
export function arcade(host, winter, beep, { joy, axis }) {
  return new Promise((ok) => {
    const W = 200,
      H = 150,
      c = document.createElement('canvas')
    c.width = W
    c.height = H
    const box = document.createElement('div')
    box.className = 'tube'
    box.append(c)
    host.append(box)
    const g = c.getContext('2d'),
      keys = new Set(),
      dn = (e) => (e.preventDefault(), keys.add(e.code), e.code === 'Escape' && end(false)),
      up = (e) => keys.delete(e.code)
    addEventListener('keydown', dn)
    addEventListener('keyup', up)
    let x = W / 2,
      tx = null,
      n = 0,
      life = 3,
      t = 0,
      last = performance.now(),
      hurt = 0,
      over = 0,
      raf,
      win = false
    c.onpointermove = c.onpointerdown = (e) => {
      const b = c.getBoundingClientRect()
      tx = ((e.clientX - b.left) / b.width) * W
    }
    const sky = Array.from({ length: 46 }, () => [Math.random() * W, Math.random() * H, 0.3 + Math.random()]),
      ob = []
    let spawn = 0.4
    const SHIP = ['...1...', '...1...', '..121..', '..121..', '.11111.', '1.1.1.1'],
      STAR = ['...3...', '..333..', '3333333', '.33333.', '.33.33.', '33...33'],
      ROCK = ['..444..', '.44454.', '4454444', '4444544', '.45444.', '..444..']
    const col = { 1: '#d8f4e0', 2: '#62e08c', 3: '#ffd45e', 4: '#8c98a8', 5: '#5a6678' }
    const spr = (m, X, Y, s = 2) =>
      m.forEach((r, j) =>
        [...r].forEach((ch, i) => {
          if (ch === '.') return
          g.fillStyle = col[ch]
          g.fillRect(Math.round(X + (i - 3.5) * s), Math.round(Y + (j - 3) * s), s, s)
        }),
      )
    function end(r) {
      cancelAnimationFrame(raf)
      removeEventListener('keydown', dn)
      removeEventListener('keyup', up)
      box.remove()
      ok(r)
    }
    const text = (s, X, Y, f = '#62e08c', z = 9) => {
      g.fillStyle = f
      g.font = '700 ' + z + 'px monospace'
      g.textAlign = 'center'
      g.fillText(s, X, Y)
    }
    function loop(now) {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      g.fillStyle = '#05100c'
      g.fillRect(0, 0, W, H)
      for (const s of sky) {
        s[1] = (s[1] + s[2] * 34 * dt) % H
        g.fillStyle = 'rgba(130,220,170,' + s[2] * 0.5 + ')'
        g.fillRect(s[0] | 0, s[1] | 0, 1, 1)
      }
      if (over) {
        over -= dt
        text(win ? (winter ? 'ПРИЁМ! ПРИЁМ!' : 'РЕКОРД!') : 'КОНЕЦ ИГРЫ', W / 2, 62, win ? '#ffd45e' : '#ff7a5e', 16)
        text(win ? (winter ? 'НА ЛИНИИ: МИШКА' : 'УРОВЕНЬ 9: ТОЛЬКО ДЛЯ ДВОИХ') : 'ЕЩЁ РАЗ?', W / 2, 84)
        if (over <= 0) end(win)
        return
      }
      const d = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) + joy.x + axis()
      if (d) (x += d * 120 * dt), (tx = null)
      else if (tx !== null) x += Math.max(-130 * dt, Math.min(130 * dt, tx - x))
      x = Math.max(8, Math.min(W - 8, x))
      spawn -= dt
      if (spawn < 0 && t > 1.2) {
        spawn = 0.62 - n * 0.045
        ob.push({ s: Math.random() < 0.3, x: 10 + Math.random() * (W - 20), y: -8, v: 46 + Math.random() * 34 + n * 7 })
      }
      for (let i = ob.length; i--; ) {
        const o = ob[i]
        o.y += o.v * dt
        spr(o.s ? STAR : ROCK, o.x, o.y)
        if (Math.abs(o.x - x) < 11 && Math.abs(o.y - (H - 14)) < 10) {
          ob.splice(i, 1)
          if (o.s) {
            n++
            beep(880 + n * 110, 0.12, 0.05)
            if (n >= 5) (win = true), (over = 2.4), [0, 1, 2, 3].forEach((k) => setTimeout(() => beep([660, 880, 1100, 1320][k], 0.14, 0.05), k * 130))
          } else if (hurt <= 0) {
            life--
            hurt = 1.2
            beep(110, 0.3, 0.08)
            if (!life) over = 1.8
          }
        } else if (o.y > H + 10) ob.splice(i, 1)
      }
      hurt -= dt
      if (hurt <= 0 || (t * 12) % 2 < 1) spr(SHIP, x, H - 14)
      text('ЗВЁЗДЫ ' + n + '/5', 34, 11)
      text('♥'.repeat(life), W - 22, 11, '#ff7a5e')
      if (t < 2.4) text('ЗВЕЗДОЛЁТ', W / 2, 58, '#ffd45e', 18), text('← ЛОВИ ЗВЁЗДЫ →', W / 2, 78)
    }
    raf = requestAnimationFrame(loop)
  })
}
