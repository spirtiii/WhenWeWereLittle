import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, interact, goal } from './story.js'

function run(
  { deal = 0, share = 0, invite = 0, reply = 0, phone = 0, split = 0, help = 0, stars = false },
  order,
) {
  let s = fresh(),
    result,
    choices
  const api = {
    s,
    save() {},
    toast() {},
    memory() {},
    next() {
      s.stage++
    },
    go(zone) {
      s.zone = zone
    },
    say(name, text, opts) {
      choices = opts
    },
    sleep() {
      s.winter = true
      s.stage++
      s.items = []
      s.money = 0
    },
    finish(i) {
      result = i
    },
  }
  function use(id, choice = 0) {
    assert.equal(id, goal(s).id)
    interact({ id }, api)
    while (choices) {
      let fn = choices[choice][1]
      choices = null
      choice = 0
      fn?.()
    }
  }
  use('bed')
  use('mum', help)
  use('coat')
  use('stairs')
  use('yard')
  use('misha', deal)
  use('fort')
  use('lena', share)
  use('tree')
  assert.ok(s.thing)
  use('stairs')
  use('home')
  use('mum', invite)
  use('bed')
  use('bed')
  use('mum')
  use('bag')
  use('coat')
  use('stairs')
  use('yard')
  use('school')
  use('note', reply)
  use('yard')
  use('shop')
  for (let id of order) interact({ id }, api)
  use('cash')
  assert.equal(s.money, 7)
  use('yard')
  use('tree')
  use(s.shared ? 'lena' : 'fort', split)
  use('stairs')
  use('home')
  if (stars) {
    s.star = true
    s.code = true
  }
  use('phone', phone)
  return result
}
test('Both episodes and six reachable conclusions', () => {
  const seen = new Set()
  for (let n = 0; n < 128; n++) {
    let bits = [...n.toString(2).padStart(7, '0')].map(Number)
    const [deal, share, invite, reply, phone, split, stars] = bits
    const path = { deal, share, invite, reply, phone, split, stars }
    let a = run(path, ['bread', 'milk', 'apple'])
    assert.equal(a, run(path, ['milk', 'apple', 'apple', 'bread']))
    seen.add(a)
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5])
})
