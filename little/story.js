// Сюжет: чистая логика без графики. Все действия идут через api, поэтому её можно проверить тестами.
import { T } from './lines.js'
// [имя шага, время, задача, куда идти]
export const steps = [
  ['bed', '08:12', 'Встать с кровати', 'bed'],
  ['window', '08:13', 'Отдёрнуть занавеску и открыть окно', 'window'],
  ['food', '08:16', 'На кухню к маме', 'mum'],
  ['coat', '08:42', 'Одеться в прихожей', 'coat'],
  ['map', '09:05', 'Мишка с картой ждёт у качелей', 'misha'],
  ['volga', '10:10', 'Загадка: конь железный, овса не ест', 'volga'],
  ['cellar', '11:00', 'Подвал в нашем подъезде, дверь под лестницей', 'cellar'],
  ['plugs', '11:25', 'Найти в темноте три пробки', 'plug'],
  ['pipe', '11:50', 'Заглянуть за третью трубу', 'pipe'],
  ['goal', '16:30', 'Отыграть у Славика половину карты', 'slava'],
  ['hatch', '19:10', 'Наверх, к люку на крышу', 'hatch'],
  ['loft', '19:25', 'Старая голубятня', 'loft'],
  ['tree', '20:10', 'Закопать свой клад под берёзой', 'tree'],
  ['letter', '20:35', 'Отдать письмо: тёте Вале или дяде Серёже', 'aunt'],
  ['dinner', '21:00', 'Домой, на ужин', 'mum'],
  ['signal', '22:10', 'Три вспышки в окно: сигнал Мишке', 'window'],
  ['night', '22:20', 'Лечь спать', 'bed'],
  ['wbed', '06:00', 'Встать с кровати', 'bed'],
  ['flash', '06:02', 'Кто-то мигает из пустой квартиры. Ответить', 'window'],
  ['kasha', '06:15', 'Завтрак на кухне', 'mum'],
  ['bag', '06:35', 'Собрать рюкзак в комнате', 'bag'],
  ['wcoat', '06:50', 'Одеться в прихожей', 'coat'],
  ['desk', '07:20', 'В школу, за свою парту', 'desk'],
  ['shop', '14:35', 'В «Пятёрочку»', 'bread'],
  ['cash', '15:05', 'Оплатить покупки', 'cash'],
  ['chase', '15:20', 'Догнать красную шапку', 'dimka'],
  ['hole', '15:40', 'Туда, где закопали', 'tree'],
  ['key', '15:55', 'Попасть на крышу', 'hatch'],
  ['top', '16:10', 'Кто-то стоит у голубятни', 'misha'],
  ['bus', '16:48', 'Успеть на автобус', 'busstop'],
]
export const N = Object.fromEntries(steps.map((s, i) => [s[0], i]))
export const WINTER = N.wbed
export const goods = { bread: ['Хлеб', 22], milk: ['Молоко', 39], apple: ['Яблоки', 32], ice: ['Пломбир', 15], soda: ['Тархун', 24] }
const need = ['bread', 'milk', 'apple']
export const WRAPS = 12
export const endings = ['И до завтра', 'Последний автобус', 'Тайник до 2044 года', 'Задняя дверь', 'Как мы попрощались', 'Три вспышки', 'Полдвора на крыше', 'Банда с крыши']
export const fresh = () => ({ v: 3, stage: 0, winter: false, trust: 0, money: 50, items: [], cart: [], time: '08:12', away: [], met: {}, plugs: [], wraps: [] })
export function goal(s) {
  let [key, time, title, id] = steps[Math.min(s.stage, steps.length - 1)]
  if (key === 'shop') {
    const left = need.filter((i) => !s.cart.includes(i))
    id = left[0] || 'cash'
    title = left.length ? 'В «Пятёрочку»: ' + left.map((i) => goods[i][0].toLowerCase()).join(', ') : 'Оплатить покупки'
  }
  if (key === 'plugs') {
    if (s.plugs.length > 2) (id = 'panel'), (title = 'Вкрутить пробки в щиток')
    else if (s.plugs.length) title = 'Найти в темноте три пробки: есть ' + s.plugs.length
  }
  if (key === 'key' && !s.roofkey) (id = 'slava'), (title = s.duel ? 'Попасть в Славика снежком: ' + (s.duel - 1) + ' из 3' : 'Славик у подъезда. Ключ от крыши у него')
  if (key === 'top' && s.trust < 1) (id = 'loft'), (title = 'Заглянуть в голубятню')
  return { key, id, title, time }
}
export const friends = (s) => [s.key, s.cat, s.bag, s.nose, s.bikekid].filter(Boolean).length > 2
// какой финал: Мишка на крыше ждал того, кто был ему другом летом
export const ending = (s) => (s.keepshut ? 2 : /[vs]/.test(s.letter || '') && s.pushed ? 0 : s.star && s.code ? 5 : friends(s) ? 6 : s.trio && s.slavik ? 7 : 4)
export async function interact(o, api) {
  const { s, say, ask, toast, next } = api,
    id = o.id,
    n = s.stage,
    w = s.winter,
    at = (k) => n === N[k],
    past = (k) => n > N[k]
  const take = (i) => s.items.includes(i) || s.items.push(i),
    lose = (i) => (s.items = s.items.filter((x) => x !== i)),
    has = (i) => s.items.includes(i),
    // первый разговор отличается от следующих
    once = (k) => (s.met[k] ? false : (s.met[k] = 1)),
    pick = (k, ...a) => say(a[(s.met[k] = (s.met[k] || 0) + 1) % a.length])
  // --- окно: крик Мишки, сигнал фонариком и ответ через полгода
  if (id === 'window') {
    if (at('window')) {
      await api.openWindow()
      await say('m_win1', 'h_win', 'm_win2')
      return next()
    }
    if (at('signal')) {
      await api.signal()
      await say('sig')
      s.signal = true
      return next()
    }
    if (at('flash')) {
      await api.signal()
      await say('flash2')
      next()
      return api.shout('mum_wake')
    }
    return api.toggleWindow()
  }
  // --- мама
  if (id === 'mum') {
    if (at('food')) {
      await say('mum_food')
      if ((await ask(['h_help', 'h_run'])) === 0) {
        await say('h_help', 'mum_torch')
        s.help = true
        take('Папин фонарик')
        api.show()
        api.memory('Папин фонарик', 'Он светит жёлтым, как будто внутри кусочек лета.')
      } else {
        await say('h_run')
        s.trust++
      }
      api.eat()
      await say('mum_go')
      return next()
    }
    if (at('letter')) {
      await say('keep')
      s.letter = 'no'
      api.leave('misha')
      next()
      return
    }
    if (at('dinner')) {
      await api.sitDown()
      await say('mum_dinner')
      if ((await ask(['h_moving', 'h_unsaid'])) === 0) await say('h_moving', 'mum_move')
      else await say('h_unsaid', 'mum_say')
      return next()
    }
    if (at('kasha')) {
      await api.sitDown()
      await say('mum_kasha')
      if ((await ask(['h_called', 'h_date'])) === 0) await say('h_called', 'mum_called')
      else await say('h_date', 'mum_date')
      s.money += 100
      api.eat()
      return next()
    }
    if (at('signal') || at('night')) return say('mum_night')
    if (w) return say(past('desk') && !s.paid ? 'mum_shop' : 'mum_scarf')
    return say(past('coat') ? 'mum_idle_s' : 'mum_go')
  }
  if (id === 'coat') {
    take(w ? 'Куртка и варежки' : 'Ключи от квартиры')
    api.dress()
    return next()
  }
  if (id === 'bag') {
    await say('note1', 'h_who')
    take('Записка с загадкой')
    take('Список продуктов')
    api.memory('Первая записка', 'Тебя спрашивают, а ты молчишь. Где ты? Кажется, это про школу.')
    return next()
  }
  // --- карта
  if (id === 'misha') {
    if (at('map')) {
      await say('m_map1', 'm_map2')
      if ((await ask(['h_trio', 'h_duo'])) === 0) {
        await say('h_trio', 'm_trio', 'lena_in')
        s.trio = true
        api.follow('lena', true)
      } else {
        await say('h_duo', 'm_duo')
        s.promise = true
        s.trust++
      }
      take('Половина карты')
      api.memory('Карта 1984 года', 'Три загадки и подпись «С + В». Нарисована химическим карандашом.')
      await say('riddle1')
      api.follow('misha', true)
      return next()
    }
    if (at('top')) return api.reunion()
    if (has('Пломбир') && !s.iced && !w) {
      if ((await ask(['h_ice', 'Съесть самому'])) === 0) {
        await say('h_ice', 'misha_ice')
        s.trust++
      }
      s.iced = true
      return lose('Пломбир')
    }
    return pick('misha', 'misha_idle2', 'misha_idle1')
  }
  if (id === 'volga') {
    if (!at('volga')) return toast(w ? 'Замёрзла насмерть' : 'Под крылом пыль и чьё-то старое гнездо')
    await say('s_what')
    if ((await ask(['h_honest', 'h_lie'])) === 0) {
      s.honest = true
      await say('h_honest', 's_84')
    } else await say('h_lie', 's_ball')
    api.rummage()
    await say('riddle2', 'h_cellar', 'm_scared')
    take('Ржавый ключ')
    api.memory('Под крылом «Волги»', 'Ключ на верёвочке и вторая загадка. Она лежала тут дольше, чем мы живём.')
    return next()
  }
  // --- подвал
  if (id === 'cellar') {
    if (!at('cellar')) return toast('Заперто. Из-под двери тянет сыростью')
    await api.travel('cellar')
    api.slam()
    await say('sl_lock', 'm_locked', 'h_plugs')
    return next()
  }
  if (id === 'plug') {
    if (s.plugs.includes(o.k)) return
    s.plugs.push(o.k)
    api.show()
    toast('Пробка, ' + s.plugs.length + ' из 3')
    if (s.plugs.length === 1) return say('m_drip')
    if (s.plugs.length === 2 && !s.catfound) {
      s.catfound = true
      api.show()
      await say('m_eyes')
      return api.memory('Котята', 'Муська спрятала их за котлом. Четверо, и все рыжие.')
    }
    return
  }
  if (id === 'panel') {
    if (!at('plugs')) return toast('Гудит и пахнет жжёной пылью')
    if (s.plugs.length < 3) return toast('Не хватает пробок: нужно ещё ' + (3 - s.plugs.length))
    await api.light()
    await say('m_light')
    return next()
  }
  if (id === 'kittens') return once('kit') ? say('h_cat') : toast('Муська смотрит так, будто это её подвал')
  if (id === 'pipe') {
    if (!at('pipe')) return toast('Труба тёплая, как бок у кота')
    await say('tin1', 'm_photo')
    if ((await ask(['Прочитать письмо', 'Не читать чужое'])) === 0) {
      s.read = true
      await say('letter', 'm_read')
    } else await say('m_noread')
    take('Письмо 1984 года')
    api.memory('Письмо', s.read ? 'Валя, вернусь из армии, давай поженимся. Серёжа. Она его так и не нашла.' : 'Конверт без марки: «Вале, лично в руки». Мы его не вскрыли.')
    await api.slam(true)
    await say(s.trio ? 's_save' : 'lena_save')
    await api.travel('stairs')
    return next()
  }
  // --- Славик
  if (id === 'slava') {
    if (at('goal')) {
      await say('sl_1', 'h_play')
      if ((await api.penalty()) >= 3) {
        s.goalwin = true
        await say('sl_lost')
        const k = await ask(['h_why', 'h_join', 'Забрать и уйти'])
        if (k === 0) await say('h_why', 'sl_why')
        if (k === 1 || (k === 0 && (await ask(['h_join', 'Промолчать'])) === 0)) {
          await say('h_join', 'sl_join')
          s.slavik = true
        }
      } else {
        s.slavik = true
        await say('sl_share')
      }
      lose('Половина карты')
      take('Целая карта')
      await say('riddle3', 'h_roof')
      return next()
    }
    if (!w) {
      if (!past('goal')) return say('slava_dig')
      await say('slava_idle')
      if ((await ask(['h_play', 'Потом'])) !== 0) return
      await say('h_play')
      return say((await api.penalty()) >= 3 ? 'slava_win' : 'slava_lose')
    }
    if (at('key')) {
      if (s.roofkey) return
      if (s.slavik) {
        s.roofkey = true
        await say('sl_wfriend')
        return api.show()
      }
      if (s.duel) return toast('Сначала попади снежком')
      s.duel = 1
      await say('sl_wkey')
      return api.duel()
    }
    return say('slava_w')
  }
  // --- крыша
  if (id === 'hatch') {
    if (at('hatch')) {
      await api.travel('roof')
      await say('roof')
      api.memory('Крыша', 'Отсюда видно всё наше лето сразу.')
      return next()
    }
    if (at('key') && s.roofkey) {
      await api.travel('roof')
      return next()
    }
    if ((n > N.hatch && !w) || past('key')) return api.travel('roof')
    return toast(w ? 'Замок. Ключ у Славика' : 'Решётка, за ней лестница к люку. Замок')
  }
  if (id === 'hatch2') return api.travel('stairs2')
  if (id === 'loft') {
    if (at('loft')) {
      await say('loft', 'm_idea', 'm_leave')
      if ((await ask(['h_stay', 'h_late'])) === 0) await say('h_stay', 'm_stay')
      else await say('h_late', 'm_late')
      await say('m_deal', 'm_signal')
      take('Жестянка для клада')
      api.memory('Голубятня', 'Солдатская звёздочка и записка: ленты нет, значит, нет. Он ждал ответа, а она ничего не знала.')
      return next()
    }
    if (at('top') && s.trust < 1) {
      await say('m_note', 'h_bus')
      next()
      return api.bus()
    }
    return toast(w ? 'Перья, иней и чей-то красный шарф' : 'Пусто. Только перья и старые газеты')
  }
  // --- наш клад
  if (id === 'tree') {
    if (at('tree')) {
      await say('misha_put')
      const list = ['Звёздочка', 'Фантик', 'Ржавый ключ'].filter(has),
        k = await ask([...list, 'Записку «Мишка, не уезжай»'])
      s.thing = list[k] || 'Моя записка'
      lose(s.thing)
      lose('Жестянка для клада')
      await api.bury()
      await say('misha_mark')
      if ((await ask(['h_swear', 'Промолчать'])) === 0) {
        await say('h_swear')
        s.trust++
      } else s.trust--
      await say('bury')
      api.memory('Наш клад', s.thing + ' и колёсико. Две зарубки. Второе декабря.')
      return next()
    }
    if (at('hole')) {
      await say('hole', 'note4')
      return next()
    }
    return toast(w ? 'Две зарубки. Снег в них почти синий' : past('tree') ? 'Две зарубки, чтоб не забыть' : 'Берёзу сажал дед Семён, в семьдесят четвёртом')
  }
  if (id === 'bed') {
    if (!at('night')) return
    await say('mum_night')
    return api.sleep()
  }
  // --- письмо
  async function delivered(k, title, str) {
    s.letter = k
    s.trust++
    lose('Письмо 1984 года')
    api.memory(title, str)
    await say('misha_bye')
    api.leave('misha')
    next()
    api.shout('mum_window')
  }
  if (id === 'serega') {
    if (at('letter') && (await ask(['h_letter_s', 'Просто поздороваться'])) === 0) {
      await say('h_letter_s', 's_letter1', 's_letter2')
      return delivered('s', 'Дядя Серёжа', 'Если есть что сказать, говори сразу. Не делай, как я.')
    }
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
      return say('serega_idle')
    }
    if (!s.pushed) {
      await say('serega_push')
      await api.push()
      s.pushed = true
      return say('serega_started')
    }
    return say(/[vs]/.test(s.letter || '') ? 's_w_love' : 'serega_started')
  }
  if (id === 'aunt') {
    if (at('letter') && (await ask(['h_letter_v', 'Просто поздороваться'])) === 0) {
      await say('h_letter_v', 'a_letter1', 'a_letter2')
      return delivered('v', 'Тётя Валя', 'Тридцать лет она думала, что он просто забыл.')
    }
    if (!w) {
      if (s.catfound && !s.cat) {
        s.cat = true
        s.money += 15
        await say('aunt_found')
        return api.memory('Муська', 'Рыжая бандитка нашлась в подвале, да не одна. Тётя Валя дала пятнадцать рублей на мороженое.')
      }
      return say(!s.cat && once('aunt') ? 'aunt_cat' : 'aunt_idle')
    }
    if (!s.bag) {
      await say('aunt_bag')
      if ((await ask(['Донести сумку', 'Мне некогда'])) !== 0) return
      await api.carry()
      s.bag = true
      return say('aunt_bag2')
    }
    return say(/[vs]/.test(s.letter || '') ? 'aunt_w_love' : 'aunt_w')
  }
  if (id === 'key') {
    take('Ключ на десять')
    s.keyfound = true
    api.show()
    return toast('Ключ на десять. Кажется, дяди Серёжин')
  }
  // --- двор
  if (id === 'fort') {
    if (w) return
    if (n < N.volga || n > N.letter || !api.near('misha')) return toast('Одному такую не поднять. Нужен Мишка')
    await say('fort_door')
    if ((await ask(['Отдать шнурки от кед', 'Просто прислонить к стене'])) === 0) {
      s.trust++
      await api.build()
      await say('misha_lace')
    } else {
      await api.build()
      await say('misha_lean')
    }
    s.fort = true
    api.show()
    return api.memory('Штаб', 'Дом на двоих. Дверь от пианино, замок из шнурков.')
  }
  if (id === 'lena') {
    if (w) return say(at('desk') ? 'lena_w1' : 'lena_idle_w')
    return pick('lena', 'lena_idle_s2', 'lena_idle_s')
  }
  if (id === 'gramps') return pick('gramps', 'gramps1', 'gramps3', 'gramps2')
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
    return say('dimka_snow')
  }
  // погоня закончилась: догнали или Димка сам выдохся
  if (id === 'caught') {
    s.fast = !o.slow
    await say(o.slow ? 'dimka_slow' : 'dimka_caught', 'h_whogave', 'dimka_who')
    if (!o.slow) api.memory('Красная шапка', 'Три шоколадки за молчание. Димка продержался ровно минуту.')
    return next()
  }
  if (id === 'katya') {
    if (!w) return pick('katya', 'katya_hide', 'katya_idle')
    if (has('Морковка') && !s.nose) {
      s.nose = true
      lose('Морковка')
      api.show()
      return api.memory('Снеговик', 'Морковка из маминого супа. Ведро из-под картошки. Лучший снеговик двора.')
    }
    return say(s.nose || !once('red') ? 'katya_snow' : 'katya_red')
  }
  if (id === 'wrap') {
    if (s.wraps.includes(o.k)) return
    s.wraps.push(o.k)
    api.show()
    toast('Вкладыш от жвачки, ' + s.wraps.length + ' из ' + WRAPS)
    if (s.wraps.length === WRAPS) api.memory('Коллекция', 'Все двенадцать вкладышей. Мишка бы за такое отдал велосипед.'), s.trust++
    return
  }
  // --- школа
  if (id === 'desk' && at('desk')) {
    await api.classIn()
    await say('teacher_topic')
    const k = await ask(['Написать про карту и крышу', 'Написать про море', 'Сдать пустой лист'])
    s.essay = ['roof', 'sea', 'blank'][k]
    await say(['teacher_good', 'teacher_sea', 'teacher_blank'][k], 'note2', 'lena_w1')
    if ((await ask(['h_lena_in', 'h_lena_out'])) === 0) {
      s.lenaw = true
      await say('h_lena_in', 'lena_w2')
    } else await say('h_lena_out', 'lena_w3')
    await say('lessons')
    await api.classOut()
    next()
    return api.shout('mum_shop')
  }
  if (id === 'teacher') return say(s.essay === 'roof' ? 'teacher_good' : 'teacher_topic')
  // --- магазин
  if (goods[id]) {
    if (need.includes(id)) {
      if (!at('shop')) return toast(w ? 'Это уже куплено' : 'Мама не просила')
      if (s.cart.includes(id)) return toast('Уже в пакете')
      s.cart.push(id)
      api.bag()
      if (need.every((i) => s.cart.includes(i))) return next()
      return toast(goods[id][0] + ', ' + goods[id][1] + ' руб')
    }
    const [name, price] = goods[id]
    if (has(name)) return toast('Уже есть')
    if (id === 'ice' && !w) await say('cash_s')
    if (s.money < price + (w && !s.paid ? 93 : 0)) return toast('На это не хватит. Осталось ' + s.money + ' руб')
    s.money -= price
    take(name)
    if (id === 'ice') take('Фантик')
    api.bag()
    return toast(name + ', ' + price + ' руб')
  }
  if (id === 'cash') {
    if (at('cash')) {
      await say('cash_pay')
      s.money -= 93
      s.paid = true
      s.cart = []
      take('Продукты')
      take('Морковка')
      await say('cash_note', 'note3')
      return next()
    }
    return say(w && at('shop') ? 'cash_galya' : 'cash_s')
  }
  if (id === 'pc') {
    if (w && !s.star) return toast('Мишка прошёл эту игру летом. Рекорд так и стоит')
    const ok = await api.mini()
    if (!ok) return
    if (w) {
      s.code = true
      await say('misha_card')
      return api.memory('Приём', 'На экране мигнуло «Приём!». Кто-то ждёт тебя на другом конце линии.')
    }
    s.star = true
    return api.memory('Звездолёт', 'Последний уровень так и не открылся. Там написано: для двоих.')
  }
  // --- мелочи, из которых состоит двор
  if (id === 'phone') return api.dialtone(w ? (past('kasha') ? 'Занято. Мишкин номер молчит с августа' : 'Ещё шесть утра') : 'Мишка и так под окном')
  if (id === 'busstop') return say(w ? 'bus_w' : 'bus_s')
  if (id === 'mail') return say('mail_s')
  const small = {
    calendar: ['Пятнадцатое июля. Каникулы ещё сорок семь дней', 'Второе декабря обведено синей ручкой'],
    board: ['«Пропала кошка. Рыжая. Наглая»', '«Горячую воду дадут в пятницу». Зачёркнуто дважды'],
    hop: ['Кто-то дошёл до десяти и написал «Мишка дурак»', 'Под снегом где-то классики'],
    garage: ['Заперто. Внутри пахнет бензином и летом', 'Замок примёрз'],
    aunt_door: ['Тётя Валя на лавочке', 'За дверью мяукнули'],
    blackboard: ['Тряпка сухая. Мела нет', 'Мел крошится. Тема написана без единой ошибки'],
    cabinet: ['Хрусталь, фантики и фотография мамы в школьной форме', 'За стеклом сервиз, который достают на Новый год'],
    photos: ['Мы на речке. Мишка держит рыбу двумя руками. Рыба с палец', 'Мишка на всех фотографиях чуть смазан. Он не умел стоять смирно'],
    marks: ['Зарубки на косяке: мой рост по годам. Мишка выше на палец', 'Пора отмечать новый год. Мишкина зарубка осталась летней'],
    kvas: ['Кружка маленькая, шесть рублей. Мишка умеет выпить залпом', 'Бочку увезли до мая'],
    guitar: ['Три струны из шести. Этого хватает на Цоя', 'Папина гитара. Она звучит даже молча'],
    aquarium: ['Гуппи по имени Гагарин', 'Гагарин спит'],
    globe: ['Пермь. Полторы тысячи километров, если по линейке', 'Крутишь, и всё равно останавливается на Перми'],
    pigeons: ['Гули-гули. Они тут главные', 'Им тоже холодно'],
  }[id]
  if (small) return toast(small[+!!w])
}
// встреча на крыше: сюда ведут все удачные дороги
export async function reunion(api) {
  const { s, say, ask } = api
  await say('m_roof1', 'h_roof1', 'm_roof2', 'm_roof3')
  if ((await ask(['h_forgive', 'h_angry'])) === 0) await say('h_forgive')
  else await say('h_angry', 'm_sorry')
  await say('m_open')
  if ((await ask(['Открыть жестянку', 'Пусть лежит до 2044 года'])) === 0) {
    await say('inside')
    api.memory('Колёсико', 'И ' + (s.thing || 'моя записка').toLowerCase() + '. Всё на месте.')
  } else s.keepshut = true
  const e = ending(s)
  if (e === 0) await say('s_job', 'm_job')
  if (e === 6) await say('a_cake')
  if (e === 7) await say('l_gang')
  if (e === 4 || e === 5) await say('m_bus_bye')
  return api.finish(e)
}
// удачный снежок
export async function snowHit(who, api) {
  const { s, say, memory } = api
  if (who.id === 'slava' && s.duel && !s.roofkey) {
    s.duel++
    if (s.duel > 3) {
      s.roofkey = true
      await say('sl_whit')
      memory('Меткий глаз', 'Три снежка, три попадания. Славик отдал ключ и даже не обиделся.')
      return api.show()
    }
    return say(s.duel === 2 ? 'sl_whit1' : 'dimka_hit')
  }
  if (who.id !== 'dimka' || s.stage === N.chase) return
  s.hits = (s.hits || 0) + 1
  if (s.hits % 2) await say('dimka_hit')
  if (s.hits === 3) memory('Снежная война', 'Три попадания. Димка до сих пор вытряхивает снег из-за шиворота.')
}
export const text = (id) => T[id]?.[1] || id
export { T }
