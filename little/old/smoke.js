// Dev-only integration check. Navigate by finding free grid cells and simulating control input.
window.walkTest = async function () {
  const log = []
  cfg.q = 0
  await start({ s: fresh() })
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const engineRender = engine.r.render
  engine.r.render = () => {}
  const tick = (z = 0, x = 0) => engine.update(0.04, { x, z }, toast, sound)
  function walk() {
    const target = engine.k.items.find((o) => o.id === goal(s).id)
    const { pos, k } = engine
    const queue = [[pos.x, pos.z, []]],
      visited = new Set()
    let path
    for (let i = 0; i < queue.length; i++) {
      const [x, z, p] = queue[i]
      if (
        Math.hypot(x - target.x, z - target.z) < target.range - 0.18 &&
        (s.zone !== 'home' || (x - 0.4) * (target.x - 0.4) > 0)
      ) {
        path = p
        break
      }
      for (let [a, b] of [
        [0.25, 0],
        [0, 0.25],
        [-0.25, 0],
        [0, -0.25],
      ]) {
        const u = x + a,
          v = z + b,
          id = Math.round(u * 4) * 1000 + Math.round(v * 4)
        if (visited.has(id) || Math.abs(u) > 28 || Math.abs(v) > 21) continue
        visited.add(id)
        if (
          !k.solids.some(([l, t, r, d]) => u > l - 0.265 && u < r + 0.265 && v > t - 0.265 && v < d + 0.265)
        )
          queue.push([u, v, [...p, [u, v]]])
      }
    }
    if (!path) throw Error('No path to ' + target.id)
    for (const [x, z] of path) {
      for (let i = 0; i < 6 && Math.hypot(pos.x - x, pos.z - z) > 0.118; i++) {
        engine.yaw = Math.atan2(pos.x - x, pos.z - z)
        tick(-1)
      }
    }
    engine.yaw = Math.atan2(pos.x - target.x, pos.z - target.z)
    tick()
    tick()
    tick()
    if (engine.active !== target)
      throw Error(
        'Blocked at ' +
          s.zone +
          ' ' +
          JSON.stringify(engine.snapshot()) +
          ' when looking for ' +
          target.id +
          ', got ' +
          engine.active?.id,
      )
    log.push(s.stage + ' ' + target.id)
    use()
  }
  try {
    for (let i = 0; i < 45; i++) {
      walk()
      if (mode === 'sleep') await wait(5700)
      if (s.stage === 18 && mode === 'panel' && log.at(-1) === '18 phone') {
        $('modal').querySelector('button').click()
        log.push($('modal').innerText)
        break
      }
      while (mode === 'panel') $('modal').querySelector('button').click()
      await wait(1)
    }
  } catch (e) {
    log.push('ERR ' + e.stack)
  }
  engine.r.render = engineRender
  mode = 'test'
  return log
}
