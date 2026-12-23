import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, interact, goal, ending, endings, steps, goods, N, WINTER, WRAPS, reunion, snowHit } from './story.js'
import { T, who } from './lines.js'
// проходит игру с заданными ответами; ключ ответа — первый вариант выбора
async function play(pick = {}, side = []) {
  const s = fresh(),
    said = [],
    seen = {}
  let end = null
  const api = {
    s,
    say: async (...ids) => ids.forEach((i) => (assert.ok(T[i], 'нет реплики ' + i), said.push(i))),
    ask: async (o) => {
      const k = pick[o[0]] ?? 0
      assert.ok(o[k] !== undefined)
      return k
    },
    next: () => {
      s.stage++
      s.time = goal(s).time
    },
    toast() {},
    memory: (k, v) => (assert.ok(k && v), (seen[k] = v)),
    finish: async (e) => (end = e),
    penalty: async () => pick.goals ?? 3,
    mini: async () => pick.mini ?? true,
    near: () => true,
    sleep: async () => Object.assign(s, { winter: true, stage: WINTER, time: '06:00', money: 0, items: s.items.filter((i) => i === 'Звёздочка'), met: {} }),
    reunion: () => reunion(api),
    duel: async () => {
      for (let i = 0; i < 3; i++) await snowHit({ id: 'slava' }, api)
    },
    bus: async () => (await api.say(pick.late ? 'e1' : 'm_bus_ok'), api.finish(pick.late ? 1 : 3)),
  }
  for (const k of ['eat', 'sitDown', 'dress', 'follow', 'leave', 'build', 'show', 'bury', 'shout', 'push', 'carry', 'kidRide', 'classIn', 'classOut', 'bag', 'dialtone', 'openWindow', 'toggleWindow', 'signal', 'travel', 'slam', 'light', 'rummage']) api[k] = async () => {}
  for (let i = 0; i < 120 && end === null; i++) {
    for (const [stage, id, k] of side) if (N[stage] === s.stage && !seen[stage + id + k]) (seen[stage + id + k] = 1), await interact({ id, k }, api)
    const g = goal(s)
    if (['bed', 'wbed'].includes(g.key)) api.next()
    else if (g.key === 'chase') await interact({ id: 'caught', slow: pick.slow }, api)
    else await interact({ id: g.key === 'letter' ? pick.letter || 'aunt' : g.id, k: s.plugs.length }, api)
  }
  return { s, end, said, seen }
}
const COLD = { h_help: 0, h_trio: 0, h_swear: 1, letter: 'mum', h_why: 2 }
test('все восемь финалов достижимы честной игрой', async () => {
  const runs = {
    0: [{ h_trio: 1 }, [['hole', 'serega']]],
    1: [{ ...COLD, late: 1 }, []],
    2: [{ 'Открыть жестянку': 1 }, []],
    3: [COLD, []],
    4: [{ h_trio: 1, letter: 'mum' }, []],
    5: [{ letter: 'mum', h_help: 1 }, [['volga', 'pc'], ['kasha', 'pc'], ['pipe', 'kittens']]],
    6: [{ letter: 'mum', h_help: 1 }, [['volga', 'key'], ['volga', 'serega'], ['goal', 'aunt'], ['hole', 'aunt'], ['hole', 'katya']]],
    7: [{ letter: 'mum', h_help: 1, goals: 1 }, []],
  }
  const got = new Set()
  for (const [e, [p, side]] of Object.entries(runs)) {
    const r = await play(p, side)
    assert.equal(r.end, +e, 'финал ' + endings[e] + ', вышел ' + endings[r.end] + ' trust ' + r.s.trust)
    assert.ok(T['e' + e], 'нет текста финала')
    got.add(r.end)
  }
  assert.equal(got.size, 8)
})
test('секретный финал требует обоих эпизодов', () => {
  assert.notEqual(ending({ star: true, trust: 3 }), 5)
  assert.notEqual(ending({ code: true, trust: 3 }), 5)
  assert.equal(ending({ star: true, code: true, trust: 3 }), 5)
})
test('зимние встречи помнят лето', async () => {
  const good = await play({ goals: 1 }, [['hole', 'serega'], ['key', 'serega'], ['hole', 'aunt'], ['key', 'aunt']])
  for (const i of ['sl_share', 'sl_wfriend', 'serega_started', 's_w_love', 'aunt_bag2', 'aunt_w_love']) assert.ok(good.said.includes(i), i)
  const bad = await play({ h_why: 2, letter: 'mum' })
  for (const i of ['sl_wkey', 'sl_whit1', 'sl_whit', 'keep']) assert.ok(bad.said.includes(i), i)
  assert.ok(!bad.said.includes('sl_wfriend'))
})
test('подвал: свет не включить без трёх пробок', async () => {
  const s = { ...fresh(), stage: N.plugs, plugs: [0, 1] }
  let lit = 0
  await interact({ id: 'panel' }, { s, toast() {}, say: async () => {}, next: () => lit++, light: async () => {} })
  assert.equal(lit, 0)
})
test('письмо можно отдать двоим или не отдать', async () => {
  for (const [who, k] of [['aunt', 'v'], ['serega', 's'], ['mum', 'no']]) assert.equal((await play({ letter: who })).s.letter, k)
})
test('покупки считаются до рубля', async () => {
  const r = await play({}, [['shop', 'ice']])
  assert.equal(goods.bread[1] + goods.milk[1] + goods.apple[1], 93)
  assert.equal(r.s.money, 7)
})
test('каждая реплика звучит в игре, у каждого шага есть цель', async () => {
  const used = new Set()
  const every = [
    [{}, []],
    [{ h_trio: 1, h_help: 1, h_honest: 1, 'Прочитать письмо': 1, h_stay: 1, h_moving: 1, h_called: 1, 'Написать про карту и крышу': 1, h_lena_in: 1, h_forgive: 1, slow: 1, 'Отдать шнурки от кед': 1, letter: 'serega', goals: 1 }, []],
    [{ ...COLD, 'Написать про карту и крышу': 2 }, []],
  ]
  for (const [p, side] of every) (await play(p, side)).said.forEach((i) => used.add(i))
  const src = (await import('node:fs')).readFileSync(new URL('./story.js', import.meta.url), 'utf8') + ['film', 'crowd'].map((f) => (0, process.getBuiltinModule('fs').readFileSync)(new URL('./src/' + f + '.js', import.meta.url), 'utf8')).join('') + process.getBuiltinModule('fs').readFileSync(new URL('./main.js', import.meta.url), 'utf8')
  for (const id in T) assert.ok(used.has(id) || src.includes("'" + id + "'") || /^e\d$/.test(id), 'реплика нигде не звучит: ' + id)
  assert.equal(steps.length, 30)
  assert.equal(WRAPS, 12)
  for (const [id, [w, t]] of Object.entries(T)) assert.ok(who[w] && t.length > 2, id)
})
