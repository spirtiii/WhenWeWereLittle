// Сюжет: чистая логика без графики. Все действия идут через api, поэтому её можно проверить тестами.
import { T } from './lines.js'
export const steps = [
  ['08:12', 'Встать с кровати', 'bed'],
  ['08:16', 'На кухню к маме', 'mum'],
  ['08:42', 'Одеться в прихожей', 'coat'],
  ['09:05', 'Найти Мишку у качелей', 'misha'],
  ['11:20', 'Достроить штаб за гаражами', 'fort'],
  ['14:30', 'Поговорить с Леной', 'lena'],
  ['17:46', 'Спрятать капсулу под берёзой', 'tree'],
  ['20:35', 'Домой, на ужин', 'mum'],
  ['21:40', 'Лечь спать', 'bed'],
  ['06:00', 'Встать с кровати', 'bed'],
  ['06:15', 'Завтрак на кухне', 'mum'],
  ['06:35', 'Собрать рюкзак в комнате', 'bag'],
  ['06:50', 'Одеться в прихожей', 'coat'],
  ['07:20', 'В школу, за свою парту', 'desk'],
  ['14:35', 'В «Пятёрочку»', 'bread'],
  ['15:05', 'Оплатить покупки', 'cash'],
  ['15:25', 'К берёзе, за капсулой', 'tree'],
  ['15:50', 'Пойти по следу', 'fort'],
  ['16:40', 'Домой, к телефону', 'phone'],
]
export const goods = { bread: ['Хлеб', 22], milk: ['Молоко', 39], apple: ['Яблоки', 32], ice: ['Пломбир', 15], soda: ['Тархун', 24] }
const need = ['bread', 'milk', 'apple']
export const endings = ['И до завтра', 'Длинные гудки', 'Тот самый июль', 'Разные дворы', 'На перроне', 'Третье место у окна', 'Полдвора за столом']
export const fresh = () => ({ v: 2, stage: 0, winter: false, trust: 0, money: 50, items: [], cart: [], time: '08:12', away: [], met: {} })
export function goal(s) {
  const st = steps[Math.min(s.stage, 18)]
  let [time, title, id] = st
  if (s.stage === 14) {
    const left = need.filter((i) => !s.cart.includes(i))
    id = left[0] || 'cash'
    title = left.length ? 'В «Пятёрочку»: ' + left.map((i) => goods[i][0].toLowerCase()).join(', ') : 'Оплатить покупки'
  }
  if (s.stage === 17 && s.shared) (id = 'lena'), (title = 'Поговорить с Леной у качелей')
  return { id, title, time }
}
export const friends = (s) => !!(s.key && s.cat) || !!(s.key && s.bag) || !!(s.cat && s.bag)
export const ending = (s, call) =>
  !call ? 2 : s.star && s.code && s.help ? 5 : s.broken && s.trust < 2 ? 3 : s.trust < 1 ? (friends(s) ? 6 : 1) : s.promise ? 4 : 0
export async function interact(o, api) {
  const { s, say, ask, toast, next } = api,
    id = o.id,
    n = s.stage,
    w = s.winter
  const take = (i) => s.items.includes(i) || s.items.push(i),
    lose = (i) => (s.items = s.items.filter((x) => x !== i)),
    has = (i) => s.items.includes(i),
    // первый разговор отличается от следующих
    once = (k) => (s.met[k] ? false : (s.met[k] = 1)),
    pick = (k, ...a) => say(a[(s.met[k] = (s.met[k] || 0) + 1) % a.length])
  if (id === 'mum') {
    if (n === 1) {
      await say('mum_food')
      if ((await ask(['Помочь маме', 'h_run'])) === 0) {
        await say('h_help', 'mum_ticket')
        s.help = true
        take('Билет на поезд')
        api.memory('Билет к морю', 'Мама нашла билет с нашей первой поездки к морю. На обороте три кривые волны.')
      } else {
        await say('h_run')
        s.trust++
      }
      api.eat()
      await say('mum_go')
      return next()
    }
    if (n === 7) {
      await api.sitDown()
      await say('mum_dinner')
      if ((await ask(['h_forget', 'h_invite'])) === 0) await say('h_forget', 'mum_nina')
      else {
        await say('h_invite', 'mum_invite')
        s.invited = true
        s.trust++
      }
      return next()
    }
    if (n === 10) {
      await api.sitDown()
      await say('mum_kasha')
      if ((await ask(['h_called', 'h_date'])) === 0) await say('h_called', 'mum_called')
      else await say('h_date', 'mum_date')
      s.money += 100
      api.eat()
      return next()
    }
    if (n === 8) return say('mum_night')
    if (w) return say(n > 13 && need.some((i) => !s.cart.includes(i)) && !s.paid ? 'mum_shop' : 'mum_scarf')
    return say(n > 2 ? 'mum_idle_s' : 'mum_go')
  }
  if (id === 'coat') {
    take(w ? 'Куртка и варежки' : 'Ключи от квартиры')
    api.dress()
    return next()
  }
  if (id === 'bag') {
    take('Список продуктов')
    if (s.items.includes('Звёздочка')) toast('Звёздочка дяди Серёжи всё ещё в боковом кармане')
    return next()
  }
  if (id === 'misha' && !w) {
    if (n === 3) {
      await say('misha_hi', 'misha_secret', 'misha_plan')
      if ((await ask(['h_promise', 'h_three'])) === 0) {
        await say('h_promise', 'misha_walk')
        s.promise = true
        s.trust++
      } else await say('h_three', 'misha_ok')
      api.follow('misha', true)
      return next()
    }
    if (has('Пломбир') && !s.iced) {
      if ((await ask(['h_ice', 'Съесть самому'])) === 0) {
        await say('h_ice', 'misha_ice')
        s.trust++
      }
      s.iced = true
      return lose('Пломбир')
    }
    return pick('misha', 'misha_idle1', 'misha_idle2')
  }
  if (id === 'fort') {
    if (!w) {
      if (n < 4) return toast('Одному такую не поднять')
      if (n > 4) return
      await say('fort_door', 'misha_old')
      if ((await ask(['Отдать шнурки от кед', 'h_lean'])) === 0) {
        s.trust++
        s.laces = true
        await api.build()
        await say('misha_lace')
      } else {
        await say('h_lean', 'misha_lean')
        await api.build()
      }
      s.fort = true
      api.memory('Штаб', 'Дом на двоих и на одну очень недовольную кошку.')
      api.show()
      await say('fort_end')
      return next()
    }
    if (n === 17 && !s.shared) {
      await say('found')
      return open()
    }
    return
  }
  // капсула найдена
  async function open() {
    s.thing ||= 'Моя записка'
    take('Капсула')
    await say('inside', s.broken ? 'misha_paper2' : 'misha_paper')
    api.memory('Первый снег', 'На дне жестянки ' + s.thing.toLowerCase() + '. Внутри колёсика свёрнута полоска бумаги.')
    if (s.shared && (await ask(['h_half', 'Забрать всё себе'])) === 0) {
      await say('h_half', 'lena_half')
      s.trust++
    }
    return next()
  }
  if (id === 'lena') {
    if (!w) {
      if (n === 5) {
        await say('lena_ask')
        if ((await ask(['h_tell', 'h_tin'])) === 0) {
          await say('h_tell', 'lena_photo')
          s.shared = true
          s.broken = !!s.promise
          s.trust += s.promise ? -3 : 1
          take('Ленина фотография')
        } else {
          await say('h_tin', 'lena_tin')
          if (s.promise) s.trust++
        }
        take('Банка из-под чая')
        return next()
      }
      return pick('lena', 'lena_idle_s', 'lena_idle_s2')
    }
    if (n === 13) return say(once('lena_hall') ? 'lena_hall' : 'lena_class')
    if (n === 17 && s.shared) {
      await say('lena_found')
      return open()
    }
    return say('lena_idle_w')
  }
  if (id === 'tree') {
    if (n === 6) {
      await say('misha_put')
      const list = ['Билет на поезд', 'Ленина фотография', 'Звёздочка', 'Фантик'].filter(has),
        k = await ask([...list, 'Записку «Мишка, не уезжай»'])
      s.thing = list[k] || 'Моя записка'
      lose(s.thing)
      lose('Банка из-под чая')
      await api.bury()
      await say('misha_mark')
      if ((await ask(['h_swear', 'Промолчать'])) === 0) await say('h_swear')
      await say('bury')
      api.memory('Под берёзой', s.thing + '. Две зарубки. Второе декабря.')
      api.follow('misha', false)
      await say('misha_bye')
      api.leave('misha')
      await say('bye')
      next()
      return api.shout('mum_window')
    }
    if (n === 16) {
      await say('hole', s.shared ? 'ribbon' : 'lace')
      return next()
    }
    return toast(w ? 'Две зарубки. Снег в них почти синий' : 'На коре две короткие чёрточки')
  }
  if (id === 'bed') {
    if (n === 8) {
      await say('mum_night')
      return api.sleep()
    }
    return
  }
  // --- двор
  if (id === 'slava') {
    if (!w) {
      await say(s.goalwin ? 'slava_idle' : 'slava_dare')
      if ((await ask(['h_play', 'Потом'])) !== 0) return
      await say('h_play')
      const ok = (await api.penalty()) >= 3
      if (ok && !s.goalwin) {
        s.goalwin = true
        api.memory('Три из пяти', 'Славик отдал нам поле. До ужина.')
      }
      return say(ok ? 'slava_win' : 'slava_lose')
    }
    if (s.goalwin) return say('slava_good')
    if (!once('slavaw')) return say('slava_soft')
    await say('slava_bad')
    if ((await ask(['h_back', 'Пройти мимо'])) === 0) {
      await say('h_back', 'slava_soft')
      s.brave = true
    }
    return
  }
  if (id === 'serega') {
    if (!w) {
      if (!s.key) {
        if (has('Ключ на десять')) {
          lose('Ключ на десять')
          s.key = true
          take('Звёздочка')
          await say('serega_key')
          return api.memory('Ключ на десять', 'Дядя Серёжа подарил звёздочку со своей пилотки. Сказал, мне нужнее.')
        }
        return say(once('serega') ? 'serega_ask' : 'serega_wait')
      }
      if (s.fort && once('s84')) return say('h_1984', 'serega_1984')
      return say('serega_idle')
    }
    if (!s.pushed) {
      await say('serega_push')
      await api.push()
      s.pushed = true
      await say('serega_started')
      if (s.key && !s.shared && n >= 16) await say('serega_found')
      return
    }
    return say(s.key && !s.shared && n >= 16 ? 'serega_found' : 'serega_idle')
  }
  if (id === 'key') {
    take('Ключ на десять')
    api.show()
    s.keyfound = true
    api.hide('key')
    return toast('Ключ на десять. Кажется, дяди Серёжин')
  }
  if (id === 'cat') {
    await say('h_cat')
    api.catHome()
    s.catfound = true
    return toast('Муська фыркнула и рванула к подъезду')
  }
  if (id === 'aunt') {
    if (!w) {
      if (s.catfound && !s.cat) {
        s.cat = true
        s.money += 15
        await say('aunt_found')
        return api.memory('Муська', 'Рыжая бандитка жила за гаражами в нашем штабе. Тётя Валя дала пятнадцать рублей на мороженое.')
      }
      if (!s.cat) return say(once('aunt') ? 'aunt_cat' : 'aunt_idle')
      if (s.fort && once('a84')) return say('aunt_1984')
      return say('aunt_idle')
    }
    if (!s.bag) {
      await say('aunt_bag')
      if ((await ask(['Донести сумку', 'Мне некогда'])) !== 0) return
      await api.carry()
      s.bag = true
      return say('aunt_bag2')
    }
    return say('aunt_w')
  }
  if (id === 'gramps') return pick('gramps', 'gramps3', 'gramps1', 'gramps2')
  if (id === 'dimka') {
    if (!w) {
      if (!s.bikekid) {
        await say('dimka_bike')
        if ((await ask(['h_bike', 'Не сейчас'])) !== 0) return
        await say('h_bike')
        s.bikekid = true
        await api.kidRide()
        return say('dimka_ride')
      }
      return say('dimka_count')
    }
    if (n >= 16 && s.bikekid && once('dimka_help')) return say('dimka_help')
    return say('dimka_snow')
  }
  if (id === 'katya') {
    if (!w) return pick('katya', 'katya_hide', 'katya_idle')
    if (has('Морковка') && !s.nose) {
      s.nose = true
      lose('Морковка')
      api.show()
      return api.memory('Снеговик', 'Морковка из маминого супа. Ведро из-под картошки. Лучший снеговик двора.')
    }
    return say('katya_snow')
  }
  // --- школа
  if (id === 'desk' && n === 13) {
    await api.classIn()
    await say('teacher_topic')
    const k = await ask(['Написать про штаб и капсулу', 'Написать про море', 'Сдать пустой лист'])
    s.essay = ['fort', 'sea', 'blank'][k]
    if (k === 0) s.brave = true
    await say(['teacher_good', 'teacher_sea', 'teacher_blank'][k], 'note', 'lena_note')
    if ((await ask(['Спрятать записку в пенал', 'Ответить через весь ряд'])) === 1) await say('teacher_note', 'lena_class')
    await say('lessons')
    await api.classOut()
    next()
    return api.shout('mum_shop')
  }
  if (id === 'teacher') return say(s.essay === 'fort' ? 'teacher_good' : 'teacher_note')
  // --- магазин
  if (goods[id]) {
    if (need.includes(id)) {
      if (n !== 14) return toast(w ? 'Это уже куплено' : 'Мама не просила')
      if (s.cart.includes(id)) return toast('Уже в пакете')
      s.cart.push(id)
      api.bag()
      if (need.every((i) => s.cart.includes(i))) return next()
      return toast(goods[id][0] + ', ' + goods[id][1] + ' руб')
    }
    const [name, price] = goods[id]
    if (has(name)) return toast('Уже есть')
    if (id === 'ice' && !w && !has(name)) await say('cash_s')
    if (s.money < price + (w && !s.paid ? 93 : 0)) return toast('На это не хватит. Осталось ' + s.money + ' руб')
    s.money -= price
    take(name)
    if (id === 'ice') take('Фантик')
    api.bag()
    return toast(name + ', ' + price + ' руб')
  }
  if (id === 'cash') {
    if (n === 15) {
      await say('cash_pay')
      s.money -= 93
      s.paid = true
      s.cart = []
      take('Продукты')
      take('Морковка')
      toast('На кассе положили морковку. Бесплатно, за улыбку')
      return next()
    }
    return say(w && n === 14 ? 'cash_galya' : 'cash_s')
  }
  // --- телефон и финал
  if (id === 'phone') {
    if (n !== 18) return api.dialtone(w ? 'Занято. Мишкин номер молчит с августа' : 'Мишка и так под окном')
    await say('phone')
    if (s.trust > 0) await say('mum_pillow')
    const call = (await ask(['Набрать номер', 'Положить трубку и закрыть коробку'])) === 0,
      e = ending(s, call)
    await api.call(call, e)
    const before = { 0: 'e0m', 3: 'e3m', 4: 'e4m' }[e]
    if (before) await say(before)
    return api.finish(e)
  }
  if (id === 'pc') {
    if (w && !s.star) return toast('Мишка прошёл эту игру летом. Рекорд так и стоит')
    const ok = await api.mini()
    if (!ok) return
    if (w) {
      s.code = true
      await say('misha_card')
      return api.memory('Сигнал', 'На экране мигнуло «Приём!». Кто-то ждёт тебя на другом конце линии.')
    }
    s.star = true
    return api.memory('Звездолёт', 'Последний уровень так и не открылся. Там написано: для двоих.')
  }
  // --- мелочи, из которых состоит двор
  if (id === 'busstop') return say(w ? 'bus_w' : 'bus_s')
  if (id === 'mail') return say('mail_s')
  if (id === 'calendar') return toast(w ? 'Второе декабря обведено синей ручкой' : 'Пятнадцатое июля. Каникулы ещё сорок семь дней')
  if (id === 'board') return toast(w ? '«Горячую воду дадут в пятницу». Зачёркнуто дважды' : '«Пропала кошка. Рыжая. Наглая»')
  if (id === 'hop') return toast(w ? 'Под снегом где-то классики' : 'Кто-то дошёл до десяти и написал «Мишка дурак»')
  if (id === 'garage') return toast('Заперто. Внутри пахнет бензином и летом')
  if (id === 'aunt_door') return toast(w ? 'За дверью мяукнули' : 'Тётя Валя на лавочке')
  if (id === 'blackboard') return toast('Мел крошится. Тема написана без единой ошибки')
  if (id === 'cabinet') return toast(w ? 'За стеклом сервиз, который достают на Новый год' : 'Хрусталь, фантики и фотография мамы в школьной форме')
}
// удачный снежок
export async function snowHit(who, { s, say, memory }) {
  if (who.id !== 'dimka') return
  s.hits = (s.hits || 0) + 1
  if (s.hits % 2) await say('dimka_hit')
  if (s.hits === 3) memory('Снежная война', 'Три попадания. Димка до сих пор вытряхивает снег из-за шиворота.')
}
export const text = (id) => T[id]?.[1] || id
export { T }
