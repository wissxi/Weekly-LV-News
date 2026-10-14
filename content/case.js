// LV News, Еженедельное расследование, Дело № 01 «Передел»
// Все имена персонажей подставляются через токены: {author}, {author_nick}, {director}, {director_nick},
// {@id}, {@id.nick}, {paper}, {state}. Рендерер подставляет их во все строки.

export default {
  meta: {
    paper: 'LV News',
    paperFull: 'Las Venturas News',
    rubric: 'Еженедельное расследование',
    issue: '№ 1',
    caseNo: '01',
    date: '14.10.2026',
    period: 'с 5 по 12 октября 2026',
    readTime: '14 мин',
    state: 'Saint-Louis',
    city: 'Las Venturas',
    title: 'Передел',
    kanji: '縄張り',
    deck: 'Главный редактор {paper} провёл неделю новичком в семье Yakuza. За это время спор о границах у Royal Casino дошёл до армейских блокпостов и режима чрезвычайного положения.',
    author: { name: 'Core Moon', role: 'Главный редактор LV News' },
    director: { name: 'Rafael Romanov', role: 'Генеральный директор LV News' },
  },

  frames: {
    F01: { title: 'Strip после дождя: ряд Nissan Cedric у бордюра', aspect: '16:9', pos: '68% 50%' },
    F02: { title: 'Кабинет генерального директора, 05.10, 21:40', aspect: '16:9', pos: '35% 50%' },
    F03: { title: 'Удостоверение и приказ на столе', aspect: '16:9', pos: '40% 50%' },
    F04: { title: 'Ворота резиденции Yakuza', aspect: '16:9', pos: '66% 50%' },
    F05: { title: 'Совет семьи', aspect: '21:9', pos: '50% 50%' },
    F06: { title: 'Mercedes E500 у входа в Royal Casino', aspect: '16:9', pos: '70% 50%' },
    F07: { title: 'Парковка Come-A-Lot после стрельбы', aspect: '16:9', pos: '50% 50%' },
    F08: { title: 'Колонна Nissan Cedric поперёк бульвара', aspect: '21:9', pos: '50% 55%' },
    F09: { title: 'S.W.A.T. у оцепления на Strip', aspect: '16:9', pos: '30% 50%' },
    F10: { title: 'FBI у Four Dragons: маркеры на асфальте', aspect: '16:9', pos: '50% 55%' },
    F11: { title: 'Блокпост LV Army на Julius Thruway', aspect: '21:9', pos: '50% 50%' },
    F12: { title: 'Пресс-конференция губернатора', aspect: '16:9', pos: '62% 45%' },
    F13: { title: 'Strip в комендантский час', aspect: '21:9', pos: '40% 50%' },
    F14: { title: 'Кабинет губернатора, интервью', aspect: '16:9', pos: '35% 50%' },
    F15: { title: 'Редакция LV News на рассвете', aspect: '16:9', pos: '66% 50%' },
    F16: { title: 'Strip на рассвете после войны', aspect: '21:9', pos: '50% 60%' },
    P1: { title: '{@akane}', aspect: '2:3', pos: '50% 50%' },
    P2: { title: '{@viktor}', aspect: '2:3', pos: '50% 50%' },
    P3: { title: '{@cobalt}', aspect: '2:3', pos: '50% 50%' },
    P4: { title: '{@james}', aspect: '2:3', pos: '50% 50%' },
    P5: { title: '{@hale}', aspect: '2:3', pos: '50% 50%' },
    P6: { title: '{@ellison}', aspect: '2:3', pos: '50% 50%' },
    P7: { title: '{@hart}', aspect: '2:3', pos: '50% 50%' },
  },

  cast: [
    {
      id: 'akane', name: 'Akane Moriyama', nick: 'Akane_Moriyama',
      faction: 'Yakuza', factionKey: 'yakuza', role: 'Глава семьи (оябун)',
      skin: 13983, skinName: 'Luna Tone', vehicle: 12592, vehicleName: 'Nissan Cedric Y33',
      portrait: 'P1', height: 168,
      bio: 'Глава семьи Yakuza в Las Venturas. Говорит мало и тихо, решения объявляет после чая. Семье принадлежат Royal Casino, Four Dragons, Come-A-Lot и центральная часть Strip.',
      detail: 'За неделю ни разу не повысила голос.',
    },
    {
      id: 'viktor', name: 'Viktor Gromov', nick: 'Viktor_Gromov',
      faction: 'Русская мафия', factionKey: 'rusmafia', role: 'Лидер, «Гром»',
      skin: 13943, skinName: '2PAC', vehicle: 12588, vehicleName: 'Mercedes-Benz E500 W124',
      portrait: 'P2', height: 188,
      bio: 'Лидер Русской мафии, в своём кругу его зовут «Гром». Держит Old Venturas Strip, Pilgrim и Linden Side. Публично за неделю не высказался ни разу.',
      detail: 'Его E500 W124 на Strip узнают раньше, чем его самого.',
    },
    {
      id: 'cobalt', name: '«Кобальт»', nick: null,
      faction: 'LVPD S.W.A.T.', factionKey: 'police', role: 'Командир штурмовой группы',
      skin: 13915, skinName: 'SWAT Police', vehicle: 601, vehicleName: 'S.W.A.T.',
      portrait: 'P3', height: 183,
      bio: 'Командир штурмовой группы LVPD S.W.A.T. Имя не раскрывается, в эфире звучит только позывной. С 8 октября его группа стояла на Strip почти без смены.',
      detail: 'На любой вопрос отвечал одним словом: «Работаем».',
    },
    {
      id: 'james', name: 'Nathan James', nick: 'Nathan_James',
      faction: 'FBI', factionKey: 'fbi', role: 'Специальный агент',
      skin: 13923, skinName: 'Agent James', vehicle: 12645, vehicleName: 'FBI Audi RS 6 C8',
      portrait: 'P4', height: 181,
      bio: 'Специальный агент FBI. С 08.10 ведёт федеральное дело о конфликте в Las Venturas.',
      detail: 'В комментариях прессе называл обе семьи одинаково: «стороны».',
    },
    {
      id: 'hale', name: 'Robert Hale', nick: 'Robert_Hale',
      faction: 'LV Army', factionKey: 'army', role: 'Генерал',
      skin: 13931, skinName: 'General Army LV', vehicle: 12533, vehicleName: 'Hummer H1',
      portrait: 'P5', height: 179,
      bio: 'Генерал LV Army. Командовал оперативным подключением армии: блокпосты на выездах, затем патрули в городе.',
      detail: 'Приказы отдаёт у капота Hummer H1, без мегафона.',
    },
    {
      id: 'ellison', name: 'Richard Ellison', nick: 'Richard_Ellison',
      faction: 'Правительство', factionKey: 'gov', role: 'Губернатор штата Saint-Louis',
      skin: 13920, skinName: 'Mayor', vehicle: 12530, vehicleName: 'Cadillac Escalade',
      portrait: 'P6', height: 176,
      bio: 'Губернатор штата Saint-Louis. Подписал указ о режиме чрезвычайного положения и дал редакции генеральное интервью.',
      detail: 'Перед интервью сам положил телефон экраном вниз.',
    },
    {
      id: 'hart', name: 'Emily Hart', nick: 'Emily_Hart',
      faction: 'Medics', factionKey: 'medic', role: 'Врач',
      skin: 13930, skinName: 'Nurse', vehicle: 12638, vehicleName: 'Ford E250 Ambulance',
      portrait: 'P7', height: 165,
      bio: 'Врач больницы Las Venturas. В ночь стрельбы в Come-A-Lot приехала первой бригадой.',
      detail: 'Работала, не поднимая головы, хотя вокруг стояли люди в чёрных костюмах.',
    },
  ],

  hero: {
    frame: 'F01',
    kicker: 'Дело № 01, неделя внутри Yakuza',
  },

  lead: {
    paragraphs: [
      'С 6 по 12 октября я, {author}, был кобуном, то есть новичком, в семье Yakuza. За эти дни Русская мафия попыталась забрать часть территории семьи, Yakuza ответила всей силой, в город вошла LV Army, а губернатор {@ellison} ввёл в штате {state} режим чрезвычайного положения.',
      'Это не разоблачение. Я не искал компромат и никому в семье не говорил, зачем пришёл. Я записывал, как семья устроена изнутри и как неделя выглядела с её стороны улицы. Факты и версии я везде разделяю.',
    ],
  },

  chapters: [
    // ───────────────────────────── 1. Поручение
    {
      id: 'briefing', type: 'briefing', num: 1,
      kanji: '任務',
      title: 'Поручение', frame: 'F02',
      scene: { place: 'Кабинет генерального директора {paper}, Las Venturas', time: '05.10.2026, 21:40' },
      occasion: {
        kind: 'Сообщение источника',
        text: 'В 18:05 на редакционный номер позвонил человек, которого мы знаем по прошлым материалам о Strip. Сказал коротко: Русская мафия готовит с Yakuza «разговор» о границах у Royal Casino, и разговор будет не за столом. Имя источника не публикуем.',
      },
      intro: [
        'К звонку прибавились наши сентябрьские заметки: Mercedes E500 всё чаще стояли на Strip, где раньше парковались только Nissan Cedric. С этим я пошёл к директору.',
        'Разговор занял двадцать минут.',
      ],
      chat: [
        { k: 'me', who: '{director_nick}', text: 'поднял взгляд от монитора и отодвинул папку в сторону' },
        { k: 'say', who: '{director_nick}', text: 'Садись. Что у тебя по Strip?' },
        { k: 'say', who: '{author_nick}', text: 'Источник говорит, Русская мафия хочет забрать часть территории Yakuza. Силой.' },
        { k: 'todo', who: '{author_nick}', text: 'Запись звонка и наши заметки за сентябрь', action: 'положив флешку на стол' },
        { k: 'do', who: '{author_nick}', text: 'На флешке один аудиофайл длиной 1:12.' },
        { k: 'me', who: '{director_nick}', text: 'вставил флешку в ноутбук и молча прослушал запись' },
        { k: 'say', who: '{director_nick}', text: 'Если это правда, снаружи мы увидим только оцепление. Писать надо изнутри.' },
        { k: 'say', who: '{author_nick}', text: 'Готов зайти в Yakuza через знакомого. Новичком, без удостоверения.' },
        { k: 'say', who: '{director_nick}', text: 'Условия знаешь. Цель не раскрываешь, никого не обманываешь, законы штата не нарушаешь.' },
        { k: 'say', who: '{author_nick}', text: 'Понял. Неделя, не больше. Как выйду, сразу к вам.' },
        { k: 'me', who: '{director_nick}', text: 'достал из ящика бланк приказа и взял ручку' },
        { k: 'say', who: '{director_nick}', text: 'Тогда оформляем. С этой минуты ты не сотрудник {paper}.' },
        { k: 'todo', who: '{director_nick}', text: 'Береги себя', action: 'протянув руку через стол' },
      ],
      dismissal: {
        frame: 'F03',
        intro: [
          'Увольнение оформили в том же кабинете. Так требуют правила: журналист, ушедший в другую фракцию, не может числиться в редакции, а его уход и возвращение директор вносит в реестр.',
        ],
        chat: [
          { k: 'me', who: '{author_nick}', text: 'снял с пиджака удостоверение {paper} и положил его рядом с бланком' },
          { k: 'do', who: '{author_nick}', text: 'Удостоверение лежит на столе лицевой стороной вниз.' },
          { k: 'me', who: '{director_nick}', text: 'подписал приказ № 41-К и поставил печать' },
          { k: 'say', who: '{director_nick}', text: 'Ключи от Newsvan тоже оставь. Запись в реестр сделаю сам.' },
          { k: 'me', who: '{author_nick}', text: 'положил на стол ключи от Newsvan' },
          { k: 'me', who: '{director_nick}', text: 'убрал удостоверение и ключи в сейф и повернул ключ' },
          { k: 'sys', who: '', text: '[LV News] Генеральный директор {director_nick} уволил {author_nick}. Причина: приказ № 41-К.' },
          { k: 'sys', who: '', text: '[Организация] Вы были уволены из LV News.' },
          { k: 'me', who: '{author_nick}', text: 'вышел из кабинета и спустился к парковке' },
        ],
        document: {
          kind: 'order',
          org: 'Las Venturas News',
          title: 'Приказ № 41-К',
          subtitle: 'о временном увольнении',
          date: '05.10.2026',
          body: [
            'Временно уволить главного редактора {author} ({author_nick}) из {paper} с 05.10.2026 на срок расследования по делу № 01 «Передел».',
            'Основание: служебное задание генерального директора от 05.10.2026.',
            'На время расследования {author} не представляет редакцию, не пользуется её транспортом и удостоверением и не раскрывает цель пребывания во фракции.',
            'По завершении восстановить в прежней должности. Уход и возвращение внести в реестр кадровых перемещений.',
          ],
          signature: { name: '{director}', role: 'Генеральный директор {paper}' },
        },
      },
    },

    // ───────────────────────────── 2. Вход
    {
      id: 'infiltration', type: 'scenes', num: 2,
      kanji: '潜入',
      title: 'Вход',
      steps: [
        {
          frame: 'F04', align: 'left', heading: 'Через знакомого',
          text: [
            'В Yakuza не приходят с улицы. Меня привёл Kenji, мы знакомы с весны. Он знал, что накануне я остался без работы. Больше я ему ничего не объяснял.',
            'Ворота резиденции деревянные, над ними два красных фонаря. У ворот двое в чёрных костюмах.',
          ],
          chat: [
            { k: 'me', who: '{author_nick}', text: 'остановился в шаге от ворот, держа руки на виду' },
            { k: 'me', who: 'Daiki_Ono', text: 'шагнул навстречу и поднял ладонь' },
            { k: 'say', who: 'Daiki_Ono', text: 'Добрый вечер. Вас ждут?' },
            { k: 'say', who: 'Kenji_Sato', text: 'Он со мной. Оябун разрешила.' },
            { k: 'me', who: 'Daiki_Ono', text: 'коротко переговорил с кем-то по рации и отступил в сторону' },
            { k: 'say', who: 'Daiki_Ono', text: 'Обувь у порога. Внутри не курят.' },
            { k: 'todo', who: '{author_nick}', text: 'Понял', action: 'снимая ботинки у входа' },
            { k: 'me', who: 'Kenji_Sato', text: 'отодвинул дверь и прошёл в дом первым' },
          ],
        },
        {
          frame: 'F04', align: 'right', heading: 'Три вопроса',
          text: [
            '{@akane} приняла меня в комнате с татами и низким столом. Оябуном здесь называют главу семьи. Про прошлую работу она не спросила, и я о ней не рассказывал.',
          ],
          chat: [
            { k: 'me', who: '{author_nick}', text: 'опустился на колени у края татами и поклонился' },
            { k: 'say', who: '{@akane.nick}', text: 'Кто тебя привёл?' },
            { k: 'say', who: '{author_nick}', text: 'Kenji. Он за меня ручается.' },
            { k: 'me', who: '{@akane.nick}', text: 'перевела взгляд на Kenji' },
            { k: 'me', who: 'Kenji_Sato', text: 'коротко кивнул' },
            { k: 'say', who: '{@akane.nick}', text: 'Водить умеешь? Молчать умеешь?' },
            { k: 'say', who: '{author_nick}', text: 'Умею. И то и другое.' },
            { k: 'todo', who: '{@akane.nick}', text: 'Неделю будешь при машинах и при чае. Дальше посмотрим', action: 'поставив чашку на стол' },
          ],
        },
        {
          frame: 'F04', align: 'left', heading: 'Порядок',
          text: [
            'Порядок здесь держится на мелочах. Чай подают старшим первым, младший ждёт, пока к нему обратятся. Приказ отдают тихо и один раз, переспрашивать не принято.',
            'Моя неделя: руль Nissan Cedric Y33, ночная смена у ворот, чайник на кухне в шесть утра. Оружия мне не давали, и я его не просил.',
          ],
        },
      ],
      letterbox: {
        frame: 'F05',
        caption: 'Совет семьи, 06.10. Оябун сидит, остальные стоят вдоль стен. Новичок стоит у двери.',
      },
    },

    // ───────────────────────────── 3. Фигуранты
    {
      id: 'cast', type: 'cast', num: 3,
      kanji: '関係者',
      title: 'Фигуранты',
      intro: [
        'Семь человек, которые появляются в этом деле. Двое руководили сторонами конфликта, пятеро отвечали за последствия.',
      ],
    },

    // ───────────────────────────── 4. Хроника
    {
      id: 'chronicle', type: 'chronicle', num: 4,
      kanji: '抗争',
      title: 'Хроника передела',
      intro: [
        'Хроника с 6 по 12 октября. Схема рядом показывает, кто держал районы в тот день и где шёл спор. Отметки сделаны по моим наблюдениям и сообщениям служб.',
      ],
      days: [
        {
          date: '06.10', weekday: 'вторник', time: '19:20',
          title: '«Предложение» у Royal Casino',
          text: [
            'Два Mercedes-Benz E500 W124 трижды прошли мимо входа в Royal Casino на скорости пешехода. На третьем круге машины встали, {@viktor} вышел и облокотился на крышу второй.',
            'Семье передали условие: Royal Casino делится пополам. {@akane} выслушала, налила чай и ответила одним словом: «Нет».',
            'Я стоял у входа в казино и видел только машины. Суть «предложения» знаю со слов двух членов семьи.',
          ],
          frame: 'F06',
          state: {
            focus: 'royal-casino', zoom: 1.25,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'rusmafia', 'linden-side': 'rusmafia' },
            contested: [],
            units: [{ type: 'rusmafia', at: 'royal-casino', n: 2 }, { type: 'yakuza', at: 'four-dragons', n: 2 }],
            incidents: [{ at: 'royal-casino', label: '19:20, «предложение»' }],
            emergency: false,
            caption: '6 октября. Визит к Royal Casino',
          },
        },
        {
          date: '07.10', weekday: 'среда', time: '23:40',
          title: 'Стрельба в Come-A-Lot',
          text: [
            'На парковке Come-A-Lot ранили двоих из Yakuza. Я был за рулём в двух кварталах оттуда и приехал через десять минут.',
            '{@hart} уже работала у Ford E250. Обоих раненых увезли в больницу, оба выжили.',
            'Стрелявших я не видел. В семье говорили о Русской мафии; это версия, не факт.',
          ],
          frame: 'F07',
          state: {
            focus: 'come-a-lot', zoom: 1.3,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'rusmafia', 'linden-side': 'rusmafia' },
            contested: [{ at: 'come-a-lot', by: ['yakuza', 'rusmafia'] }, { at: 'royal-casino', by: ['yakuza', 'rusmafia'] }],
            units: [{ type: 'ambulance', at: 'come-a-lot', n: 1 }, { type: 'rusmafia', at: 'come-a-lot', n: 2 }],
            incidents: [{ at: 'come-a-lot', label: '23:40, стрельба' }],
            emergency: false,
            caption: '7 октября. Стрельба в Come-A-Lot',
          },
        },
        {
          date: '08.10', weekday: 'четверг', time: '02:00',
          title: 'Колонна на Strip',
          text: [
            'Ночью двенадцать Nissan Cedric встали поперёк Strip, я вёл третий. Люди вышли из машин и стояли молча, выстрелов с их стороны я не слышал.',
            'К утру Pilgrim, Old Venturas Strip и Caligula\'s Palace стали спорными. LVPD подняла S.W.A.T. под командой {@cobalt}, FBI открыло федеральное дело, и агент {@james} весь день работал у Four Dragons.',
          ],
          frame: 'F09',
          state: {
            focus: 'strip', zoom: 1.05,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'rusmafia', 'linden-side': 'rusmafia' },
            contested: [{ at: 'pilgrim', by: ['yakuza', 'rusmafia'] }, { at: 'old-strip', by: ['yakuza', 'rusmafia'] }, { at: 'caligulas', by: ['yakuza', 'rusmafia'] }],
            units: [{ type: 'yakuza', at: 'strip', n: 5 }, { type: 'swat', at: 'strip', n: 2 }, { type: 'police', at: 'come-a-lot', n: 3 }, { type: 'fbi', at: 'four-dragons', n: 2 }],
            incidents: [{ at: 'strip', label: 'Колонна Yakuza' }, { at: 'four-dragons', label: 'FBI на месте' }],
            emergency: false,
            caption: '8 октября. Ответ Yakuza',
          },
        },
        {
          date: '09.10', weekday: 'пятница', time: '06:10',
          title: 'Город втягивается',
          text: [
            'В ночь на пятницу в войну вошли те, кого она не касалась. Байкерские клубы и уличные банды стреляли в Redsands East, Linden Side и Rockshore East, каждый за свой интерес.',
            'В 06:10 генерал {@hale} выставил блокпосты LV Army на выездах из города к Julius Thruway. Армию подключили оперативно, до решения губернатора.',
            'Утром я провёз старшего мимо одного из блокпостов. После полудня семья получила приказ без нужды из резиденции не выезжать.',
          ],
          frame: 'F11',
          state: {
            focus: null, zoom: 0.9,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'rusmafia', 'linden-side': 'rusmafia' },
            contested: [{ at: 'pilgrim', by: ['yakuza', 'rusmafia'] }, { at: 'old-strip', by: ['yakuza', 'rusmafia'] }, { at: 'caligulas', by: ['yakuza', 'rusmafia'] }, { at: 'redsands-east', by: ['third', 'rusmafia'] }, { at: 'linden-side', by: ['third', 'rusmafia'] }, { at: 'rockshore', by: ['third', 'yakuza'] }],
            units: [{ type: 'army', at: 'kacc', n: 2 }, { type: 'armytruck', at: 'freight-depot', n: 1 }, { type: 'army', at: 'airport', n: 2 }, { type: 'swat', at: 'strip', n: 2 }, { type: 'police', at: 'redsands-east', n: 2 }],
            incidents: [{ at: 'redsands-east', label: 'Третьи стороны' }, { at: 'kacc', label: 'Блокпосты LVA' }],
            emergency: false,
            caption: '9 октября. Город втягивается',
          },
        },
        {
          date: '10.10', weekday: 'суббота', time: '14:00',
          title: 'Режим ЧП',
          text: [
            'В 14:00 губернатор {@ellison} объявил режим чрезвычайного положения в штате {state}.',
            'Семья слушала трансляцию на кухне. {@akane} выключила звук раньше, чем губернатор закончил, и сказала: «Теперь будет тихо».',
          ],
          state: {
            focus: 'strip', zoom: 0.95,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'rusmafia', 'linden-side': 'rusmafia' },
            contested: [{ at: 'pilgrim', by: ['yakuza', 'rusmafia'] }, { at: 'old-strip', by: ['yakuza', 'rusmafia'] }, { at: 'caligulas', by: ['yakuza', 'rusmafia'] }, { at: 'redsands-east', by: ['third', 'rusmafia'] }, { at: 'linden-side', by: ['third', 'rusmafia'] }, { at: 'rockshore', by: ['third', 'yakuza'] }],
            units: [{ type: 'army', at: 'strip', n: 3 }, { type: 'armytruck', at: 'strip', n: 1 }, { type: 'army', at: 'kacc', n: 2 }, { type: 'army', at: 'airport', n: 2 }, { type: 'army', at: 'freight-depot', n: 1 }, { type: 'swat', at: 'caligulas', n: 2 }, { type: 'fbi', at: 'four-dragons', n: 1 }],
            incidents: [{ at: 'strip', label: '14:00, режим ЧП' }],
            emergency: true,
            caption: '10 октября. Чрезвычайное положение',
          },
        },
        {
          date: '11.10', weekday: 'воскресенье', time: '21:00',
          title: 'Перемирие без подписей',
          text: [
            'Стрельба прекратилась. Никто ничего не подписывал: люди просто перестали выезжать.',
            'Вечером я проезжал Pilgrim. Машин Русской мафии там не было, у заправки стояли два Nissan Cedric. На схеме район отмечен за Yakuza. В остальных спорных районах стрельба стихла без смены хозяев.',
          ],
          state: {
            focus: null, zoom: 0.9,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'yakuza', 'linden-side': 'rusmafia' },
            contested: [],
            units: [{ type: 'army', at: 'strip', n: 2 }, { type: 'army', at: 'kacc', n: 1 }, { type: 'army', at: 'airport', n: 1 }, { type: 'police', at: 'come-a-lot', n: 2 }],
            incidents: [{ at: 'pilgrim', label: 'Тишина' }],
            emergency: true,
            caption: '11 октября. Перемирие де-факто',
          },
        },
        {
          date: '12.10', weekday: 'понедельник', time: '06:30',
          title: 'Выход из семьи',
          text: [
            'После утреннего чая я попросил у {@akane} разрешения уйти, как здесь принято. Причину не называл, она не спросила.',
            'Сказала только: «Пиши аккуратно». Я понял, что она догадывалась, кем я был до этой недели. Цель своего пребывания я ей так и не раскрыл.',
            'В тот же день режим ЧП продлили до 15 октября включительно.',
          ],
          state: {
            focus: 'four-dragons', zoom: 1.1,
            owners: { 'four-dragons': 'yakuza', 'royal-casino': 'yakuza', 'come-a-lot': 'yakuza', 'strip': 'yakuza', 'old-strip': 'rusmafia', 'pilgrim': 'yakuza', 'linden-side': 'rusmafia' },
            contested: [],
            units: [{ type: 'army', at: 'strip', n: 1 }, { type: 'police', at: 'four-dragons', n: 1 }],
            incidents: [{ at: 'four-dragons', label: 'Выход из семьи' }],
            emergency: true,
            caption: '12 октября. ЧП продлено до 15.10',
          },
        },
      ],
    },

    // ───────────────────────────── интерлюдия
    {
      id: 'quote', type: 'quote', frame: 'F08',
      text: 'Едем все. Никто не стреляет первым.',
      who: '{@akane}',
      role: 'оябун Yakuza, приказ семье в ночь на 8 октября',
    },

    // ───────────────────────────── 5. Доказательная база
    {
      id: 'evidence', type: 'evidence', num: 5,
      kanji: '証拠',
      title: 'Доказательная база',
      intro: [
        'Всё ниже я видел или снял сам, кроме того, что помечено иначе. У каждой единицы описи свой статус: подтверждено, свидетель, версия, не подтверждено.',
      ],
      spotlights: [
        {
          frame: 'F07',
          title: 'Парковка Come-A-Lot, 07.10, 23:52',
          caption: 'Снято через двенадцать минут после стрельбы. Отметками показано только то, что видно на кадре.',
          hotspots: [
            { x: 0.22, y: 0.80, label: 'Гильзы', text: 'Не меньше девяти гильз у левого ряда машин. Калибр по кадру не определить.' },
            { x: 0.40, y: 0.52, label: 'Боковое стекло', text: 'Стекло Nissan Cedric выбито, осколки лежат в салоне. Отсюда версия, что стреляли со стороны проезда. Экспертизы у нас нет.' },
            { x: 0.80, y: 0.38, label: 'Ford E250', text: 'Скорая с включёнными маячками. По словам врача, бригада прибыла в 23:47.' },
            { x: 0.64, y: 0.66, label: '{@hart}', text: 'Врач работает с первым раненым. Второго к этому моменту уже уложили в машину.' },
            { x: 0.92, y: 0.72, label: 'Выезд', text: 'Единственный выезд с парковки. Камер на нём нет, я проверил 08.10.' },
          ],
        },
        {
          frame: 'F10',
          title: 'Four Dragons, 08.10, 15:30',
          caption: 'Работа FBI на месте. Снято из-за ленты оцепления.',
          hotspots: [
            { x: 0.30, y: 0.72, label: 'Семь маркеров', text: 'Семь жёлтых маркеров вдоль бордюра. Что под ними, с нашей точки не видно.' },
            { x: 0.48, y: 0.46, label: '{@james}', text: 'Агент сам фотографирует каждый маркер, помощников рядом нет.' },
            { x: 0.74, y: 0.44, label: 'FBI Audi RS 6 C8', text: 'Машина агента. Номер на кадре не читается, маячки за решёткой радиатора видны.' },
            { x: 0.90, y: 0.40, label: 'Cadillac Escalade', text: 'Вторая машина FBI. Приехала через сорок минут после первой; зачем, мы не знаем.' },
            { x: 0.12, y: 0.30, label: 'Вход в Four Dragons', text: 'Казино работало. Охрана семьи стояла у дверей и за ленту не заходила.' },
          ],
        },
      ],
    },

    // ───────────────────────────── 6. ЧП
    {
      id: 'emergency', type: 'decree', num: 6,
      kanji: '緊急事態',
      title: 'Чрезвычайное положение',
      frame: 'F13',
      alert: 'Режим ЧП в штате {state} действует с 10.10 и продлён до 15.10 включительно',
      text: [
        'К вечеру Strip опустел. Казино закрылись без отдельного распоряжения, такси перестали брать заказы в Pilgrim и на Old Venturas Strip.',
        'В 22:30 я вёз двоих старших от Four Dragons в резиденцию. Навстречу попались только армейские Barracks и два патруля LVPD. В 22:58 мы были за воротами.',
      ],
      press: {
        frame: 'F12',
        caption: 'Пресс-конференция губернатора, 10.10, 14:00. Наш микрофон стоит вторым слева.',
      },
      document: {
        kind: 'decree',
        org: 'Правительство штата Saint-Louis',
        title: 'Указ № 117',
        subtitle: 'о введении режима чрезвычайного положения на территории штата {state}',
        date: '10.10.2026',
        body: [
          'В связи с вооружённым противостоянием преступных группировок в Las Venturas и угрозой жизни граждан ввести на территории штата {state} режим чрезвычайного положения с 14:00 10.10.2026.',
          'Установить комендантский час с 23:00 до 06:00. Передвижение в это время допускается по служебной необходимости.',
          'LV Army выставить контрольно-пропускные пункты на Julius Thruway и въездах в город. LVPD и FBI перейти на усиленный режим несения службы.',
          'Указ действует до 12.10.2026 и может быть продлён решением губернатора.',
        ],
        signature: { name: '{@ellison}', role: 'Губернатор штата {state}' },
      },
    },

    // ───────────────────────────── 7. Интервью
    {
      id: 'interview', type: 'interview', num: 7,
      kanji: '取材',
      title: 'Генеральное интервью',
      frame: 'F14', with: 'ellison',
      place: 'Кабинет губернатора, здание правительства, Las Venturas',
      time: '12.10.2026, 19:30',
      intro: [
        'Губернатор согласился на разговор в день моего возвращения в редакцию. Тридцать минут под запись. Публикуем с сокращениями, формулировки губернатора не меняли.',
      ],
      qa: [
        {
          q: 'Почему ЧП объявили в субботу, а не в четверг, после колонны на Strip?',
          a: 'В четверг это был конфликт двух организаций, и LVPD с FBI с ним справлялись. В пятницу вошли третьи стороны, и счёт пошёл на районы, а не на улицы. ЧП нужен как раз для второй ситуации.',
        },
        {
          q: 'Армия стояла на Julius Thruway ещё до указа. На каком основании?',
          a: 'Генерал {@hale} действовал по плану оперативного реагирования, который штат утвердил заранее. Блокпосты на выездах входят в его полномочия. Указ дал ему следующие: работать в самом городе.',
        },
        {
          q: 'Вы говорили с руководством Yakuza или Русской мафии?',
          a: 'Нет. Штат не ведёт переговоров с организациями, которые выясняют отношения оружием. С ними разговаривает полиция.',
        },
        {
          q: 'Перемирие наступило в воскресенье. Это результат ЧП?',
          a: 'Я бы не стал приписывать его себе. Комендантский час и армия на улицах подняли цену ошибки для всех. Почему стороны остановились, лучше спросить у них.',
        },
        {
          q: 'Стрельбы нет с воскресенья. Зачем продлевать режим до 15 октября?',
          a: 'Затем, что тишине два дня. Спорные районы никто официально не отдал. Если снять блокпосты сегодня, завтра мы вернёмся в пятницу.',
        },
        {
          q: 'Есть ли задержанные по стрельбе 7 октября?',
          a: 'Это вопрос к FBI. Могу сказать, что федеральное дело открыто и доклады по нему я получаю каждый день.',
        },
        {
          q: 'Что вы скажете жителям Pilgrim и Old Venturas Strip?',
          a: 'Что комендантский час не наказание для них. После 15 октября мы оценим обстановку и открыто скажем, что дальше. Не пресс-релизом в полночь.',
        },
      ],
      requests: [
        { to: 'Русская мафия', who: '{@viktor}', date: '12.10', answer: 'Запрос передан через представителя в 20:40. Ответ: «Без комментариев». Повторный запрос 13.10 остался без ответа.' },
        { to: 'Yakuza', who: '{@akane}', date: '12.10', answer: '«Мы ничего не начинали. Остальное вы видели сами».' },
      ],
    },

    // ───────────────────────────── 8. Возвращение
    {
      id: 'return', type: 'return', num: 8,
      kanji: '帰還',
      title: 'Возвращение',
      frame: 'F15',
      text: [
        'В 07:20 я вошёл в редакцию без удостоверения и без доступа к эфиру. Директор ждал в кабинете.',
        'Восстановление заняло пять минут.',
      ],
      chat: [
        { k: 'me', who: '{director_nick}', text: 'открыл сейф и достал удостоверение {paper}' },
        { k: 'say', who: '{director_nick}', text: 'Вернулся. Цель не раскрывал?' },
        { k: 'say', who: '{author_nick}', text: 'Нет. Глава семьи, кажется, догадалась сама. Не от меня.' },
        { k: 'me', who: '{director_nick}', text: 'подписал приказ № 44-К о восстановлении в должности' },
        { k: 'sys', who: '', text: '[LV News] Генеральный директор {director_nick} принял {author_nick} на должность «Главный редактор».' },
        { k: 'sys', who: '', text: '[Организация] Вы были приняты в LV News.' },
        { k: 'todo', who: '{director_nick}', text: 'С возвращением', action: 'протянув удостоверение через стол' },
        { k: 'me', who: '{author_nick}', text: 'приколол удостоверение к пиджаку и сел за свой стол' },
        { k: 'do', who: '{author_nick}', text: 'На мониторе открыт пустой документ «Дело № 01».' },
      ],
      registry: {
        title: 'Реестр кадровых перемещений LV News',
        rows: [
          { date: '05.10.2026', name: '{author}', action: 'Временное увольнение на период расследования', basis: 'Приказ № 41-К', by: '{director}' },
          { date: '12.10.2026', name: '{author}', action: 'Восстановлен в должности главного редактора', basis: 'Приказ № 44-К', by: '{director}' },
        ],
      },
    },

    // ───────────────────────────── 9. Итог
    {
      id: 'verdict', type: 'verdict', num: 9,
      kanji: '結論',
      title: 'Итог',
      frame: 'F16',
      summary: [
        '**Установлено.** 6 октября два Mercedes Русской мафии трижды объехали Royal Casino, с ними был {@viktor}. 7 октября в Come-A-Lot ранили двоих из Yakuza, оба выжили. 8 октября колонна Yakuza перекрыла Strip, и три района стали спорными. 9 октября LV Army вышла на Julius Thruway, за сутки до указа о ЧП.',
        '**Не подтвердилось.** Кто стрелял в Come-A-Lot, неизвестно: версия о Русской мафии звучала только внутри Yakuza. Сколько пострадавших у Русской мафии и у третьих сторон, тоже неизвестно. Договорённость о перемирии никто не подтвердил.',
        '**Осталось открытым.** Кому достанутся Old Venturas Strip и Caligula\'s Palace, чем закончится федеральное дело FBI и вернутся ли третьи стороны, когда армия уйдёт с Julius Thruway.',
      ],
      status: {
        label: 'Дело открыто',
        note: 'Режим ЧП действует до 15.10 включительно. Если после его отмены ситуация изменится, продолжим отдельным выпуском.',
      },
      closing: [
        'Утром 12.10 я в последний раз заварил чай для старших и поехал в редакцию по пустому Strip. У Four Dragons на мокром асфальте лежал красный бумажный фонарь, сорванный ночью ветром. Армейский Barracks в конце улицы стоял там же, где в субботу.',
      ],
    },
  ],
};
