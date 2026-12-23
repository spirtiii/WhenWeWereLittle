import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { fresh, interact, goal, ending, endings, steps, goods } from './story.js'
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
    memory: (k, v) => (seen[k] = v),
    finish: async (e) => (end = e),
    penalty: async () => pick.goals ?? 3,
    mini: async () => pick.mini ?? true,
    sleep: async () => Object.assign(s, { winter: true, stage: 9, time: '06:00', money: 0, items: s.items.filter((i) => i === 'Звёздочка'), met: {} }),
  }
  for (const k of ['eat', 'sitDown', 'dress', 'follow', 'leave', 'build', 'show', 'hide', 'bury', 'shout', 'catHome', 'push', 'carry', 'kidRide', 'classIn', 'classOut', 'bag', 'dialtone', 'call']) api[k] = async () => {}
  for (let i = 0; i < 80 && end === null; i++) {
    for (const [stage, id] of side) if (stage === s.stage && !seen[stage + id]) (seen[stage + id] = 1), await interact({ id }, api)
    if ([0, 9].includes(s.stage)) api.next()
    else await interact({ id: goal(s).id }, api)
  }
  return { s, end, said, seen }
}
const LEAN = 'Отдать шнурки от кед'
test('шесть и больше финалов достижимы честной игрой', async () => {
  const runs = {
    0: [{ h_promise: 1, h_tell: 0 }, []],
    1: [{ h_promise: 1, 'Помочь маме': 0, [LEAN]: 1, h_tell: 1, h_forget: 0 }, []],
    2: [{ 'Набрать номер': 1 }, []],
    3: [{ h_promise: 0, h_tell: 0, 'Помочь маме': 0, [LEAN]: 1, h_forget: 0, h_half: 1 }, []],
    4: [{ h_promise: 0, h_tell: 1, 'Помочь маме': 1 }, []],
    5: [{ 'Помочь маме': 0, h_tell: 1 }, [[3, 'pc'], [10, 'pc']]],
    6: [{ h_promise: 1, 'Помочь маме': 0, [LEAN]: 1, h_tell: 1, h_forget: 0 }, [[4, 'key'], [4, 'serega'], [4, 'cat'], [4, 'aunt']]],
  }
  const got = new Set()
  for (const [e, [p, side]] of Object.entries(runs)) {
    const r = await play(p, side)
    assert.equal(r.end, +e, 'финал ' + endings[e] + ', вышел ' + endings[r.end] + ' trust ' + r.s.trust)
    assert.ok(T['e' + e], 'нет текста финала')
    got.add(r.end)
  }
  assert.equal(got.size, 7)
})
test('секретный финал требует обоих эпизодов', () => {
  assert.notEqual(ending({ star: true, help: true, trust: 3 }, true), 5)
  assert.notEqual(ending({ code: true, help: true, trust: 3 }, true), 5)
  assert.equal(ending({ star: true, code: true, help: true, trust: 3 }, true), 5)
})
test('зимние встречи помнят лето', async () => {
  const good = await play({ goals: 4 }, [[4, 'slava'], [4, 'dimka'], [13, 'slava'], [16, 'dimka'], [14, 'aunt'], [16, 'serega']])
  assert.ok(good.said.includes('slava_good') && good.said.includes('dimka_help') && good.said.includes('aunt_bag2') && good.said.includes('serega_started'))
  const bad = await play({ goals: 1 }, [[4, 'slava'], [13, 'slava']])
  assert.ok(bad.said.includes('slava_lose') && bad.said.includes('slava_bad') && !bad.said.includes('slava_good'))
})
test('покупки считаются до рубля', async () => {
  const r = await play({}, [[14, 'ice']])
  assert.equal(goods.bread[1] + goods.milk[1] + goods.apple[1], 93)
  assert.equal(r.s.money, 7)
})
test('у каждого шага есть цель, у каждой реплики говорящий', () => {
  assert.equal(steps.length, 19)
  for (const [id, [w, t]] of Object.entries(T)) assert.ok(who[w] && t.length > 2, id)
})
