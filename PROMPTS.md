# Промпты для кадров «Передел»

Готовый набор промптов для всех кадров F01–F16 и портретов P1–P7 для выпуска.
Промпты написаны на английском естественным языком и не привязаны к модели: подходят для
шаблонов ComfyUI **Z-Image Turbo** (картинки) и **Wan 2.2** (видео), а также для любой другой модели.
Пояснения на русском.

---

## 1. Коротко: как пользоваться

### Как собирать промпт

```
[STYLE BLOCK A или B]  +  [промпт кадра]
```

Для портретов: `[STYLE BLOCK] + [PORTRAIT FRAMING] + [описание персонажа из Character Bible]`.

- **Выберите один стиль (A или B) для ВСЕХ кадров.** Смешивать нельзя: на странице кадры идут подряд
  и перетекают друг в друга, разный стиль сразу бросается в глаза.
- Внутри промптов персонажи описаны внешностью, а не именами: модель не знает, кто такая «Akane».
  Если персонаж получается непохожим, вставьте его полный абзац из раздела 3 вместо короткого описания.
- Лицо журналиста (Core Moon) в кадрах **не появляется никогда**: только вид от первого лица, руки или спина.

### Имена файлов

Кладите готовые файлы в папку `frames/` в корне репозитория. Страница ищет файл в порядке
`webp → jpg → png`; пока файла нет, показывается оформленная заглушка.

| Что | Имя файла |
|---|---|
| Кадры | `frames/F01.webp` … `frames/F16.webp` (или `.jpg` / `.png`) |
| Мобильная версия героя (9:16) | `frames/F01-m.webp` (или `.jpg` / `.png`) |
| Портреты | `frames/P1.webp` … `frames/P7.webp` |
| Видео-луп героя (необязательно) | `frames/F01.mp4` (см. раздел 5) |

Регистр важен: `F01.webp`, а не `f01.WEBP`.

### Разрешения

| Формат | Итоговый файл | Генерировать в Z-Image Turbo (кратно 16) |
|---|---|---|
| 16:9 | 1920×1080 или 2560×1440 | 1920×1088 → обрезать до 1080; или 1344×768 → апскейл ×2 → 2560×1440 |
| 21:9 | 2560×1080 | 2560×1088 → обрезать; или 1792×768 → апскейл |
| 2:3 (портреты) | 1024×1536 | 1024×1536 сразу |
| 9:16 (F01-m) | 1080×1920 | 1088×1920 → обрезать; или 768×1344 → апскейл |

Для мобильной версии F01 лучше **сгенерировать отдельный вертикальный вариант** (промпт F01-m ниже),
чем вырезать 9:16 из горизонтального кадра: из 1920×1080 получится всего 608×1080 пикселей.
Если всё же режете, берите исходник 2560×1440 и вырезайте вокруг машин и людей.

### Сиды и последовательность

- **Одна семья сидов на сцену.** Нашли удачную композицию, зафиксируйте seed и меняйте только
  мелочи в промпте (свет, количество людей). Не перегенерируйте всё с нуля ради одной детали.
- Повторяющиеся элементы (чёрные Nissan Cedric в F01 и F08, губернатор в F12 и F14, медик в F07 и P7)
  описаны в промптах одними и теми же словами, не переписывайте их, тогда модель держит единый облик.
- Портреты P1–P7: один seed и одно рамочное описание для всех, меняется только абзац персонажа.
- Z-Image Turbo: обычно 8–9 шагов, CFG ≈ 1. При CFG = 1 негативный промпт почти не работает, поэтому
  главные запреты («no text, no logos») уже вписаны прямо в STYLE BLOCK.

### Вес файлов

PNG из ComfyUI весит 3–8 МБ, страница станет тяжёлой. Перед загрузкой конвертируйте:

- [squoosh.app](https://squoosh.app) → WebP, качество 75–82 (кадр 1920×1080 обычно 200–450 КБ);
- или из консоли: `cwebp -q 80 F01.png -o F01.webp`, либо JPG с качеством 82–85.

Ориентир: кадр ≤ 500 КБ, портрет ≤ 250 КБ.

### Приоритет

| Обязательно | Желательно (остальное покажется как оформленная заглушка) |
|---|---|
| **F01 F02 F04 F07 F09 F11 F12 F13** | F03 F05 F06 F08 F10 F14 F15 F16, F01-m, F01.mp4 |

Портреты P1–P7 генерировать не нужно: они уже отрендерены из настоящих скинов игры и лежат в `frames/`.
Порядок работы: сначала F01, затем остальные обязательные кадры.

---

## 2. Style Block

### STYLE BLOCK A. по умолчанию (игровой скриншот)

Вставляйте в начало каждого промпта.

```
Cinematic in-game screenshot of a GTA San Andreas–inspired open-world crime game, remastered with modern real-time lighting: stylized realistic 3D game graphics, slightly simplified textures and clean low-poly background geometry, a neon-lit desert casino city like Las Venturas, wet asphalt with long colourful reflections, soft volumetric haze, filmic colour grading with deep blacks, vermilion red and cool steel-blue accents, subtle film grain, anamorphic cinematic framing. No HUD, no on-screen text, no readable letters or numbers, no logos, no watermark.
```

### STYLE BLOCK B. альтернатива (иллюстрация загрузочного экрана)

```
Painted loading-screen illustration in the style of classic GTA loading screen art: bold ink outlines, flat graphic colour shapes with painterly gradients, dramatic high-contrast lighting, slightly exaggerated proportions, gritty halftone texture, limited palette of deep black, vermilion red, steel blue and warm amber, a neon desert casino city like Las Venturas. No speech bubbles, no captions, no readable letters or numbers, no logos, no watermark.
```

> Выберите **один** стиль для всех кадров и портретов. A лучше работает как фон под текстом
> (спокойнее, больше глубины). B ярче, но тяжелее читается под наложенным текстом. Если выбираете B,
> держите пустые зоны кадров особенно тёмными.

### Универсальный негативный промпт

Для моделей и шаблонов, где негатив работает (Wan 2.2, SDXL/Flux с CFG > 1):

```
readable text, letters, numbers, captions, subtitles, watermark, signature, logo, real brand logos, car badges, readable license plates, UI, HUD, extra fingers, deformed hands, extra limbs, distorted face, duplicated people, gore, blood, open wounds, corpses, severed fingers, cartoon, anime, chibi, comic style, photorealistic photo of a real person, celebrity likeness, cherry blossoms, katana, samurai armor, geisha, kimono costume, nudity, sexualized pose, revealing clothing, lowres, blurry, jpeg artifacts, oversaturated
```

Для стиля B уберите из негатива `cartoon, comic style`.

---

## 3. Character Bible

Все персонажи являются **оригинальными персонажами видеоигры**, описанными по внешнему виду игровых скинов.
Ни один не должен быть похож на реального человека. Абзацы ниже можно вставлять в промпт целиком.

### Akane Moriyama. оябун Yakuza (P1)

```
Akane, an original video-game character: a young woman in her late twenties with East Asian features, slim build, long straight glossy black hair falling past her shoulders, calm composed face with a direct, unhurried gaze. She wears a white oversized long-sleeve shirt-dress reaching just above the knee, with a dark abstract graphic print on the chest, bare legs and simple black heels, no jewellery except small earrings. Elegant, restrained and modest, dignified posture; tasteful, not sexualized.
```

### Viktor Gromov «Гром». лидер Русской мафии (P2)

```
Viktor, an original generic video-game character, not based on any real person: a tall, heavily muscular Black man in his thirties, short hair under a light beige bandana tied around his head, trimmed short beard, heavy confident stance. Shirtless, arms and chest covered with dark abstract tattoos without readable words, a thick gold chain with a round gold pendant, dark blue baggy jeans, a wide black belt with a large shiny metal belt buckle, tan leather work boots.
```

> Скин в игре называется «2PAC». **Никогда не пишите это имя в промпт и не просите сходства
> с реальными людьми**, только обобщённое описание выше.

### «Кобальт». командир S.W.A.T. LVPD (P3)

```
Cobalt, an anonymous SWAT commander, original video-game character: athletic man of average height in full black tactical gear, black ballistic helmet, black balaclava covering the whole face except the eyes, black plate carrier with pouches and a blank grey chest panel with no legible letters, black gloves, knee pads, black combat trousers and boots, a carbine slung across the chest with the muzzle pointing down.
```

### Nathan James. специальный агент FBI (P4)

```
Nathan James, an original video-game character: a fit man in his late thirties, short neat brown hair, clean-shaven, attentive serious face. Navy-blue zip windbreaker jacket with small yellow lettering on the chest that is not legible, a dark knit sweater underneath with a white shirt collar showing, dark trousers, black shoes, an ID badge on a lanyard.
```

### Robert Hale. генерал LV Army (P5)

```
General Robert Hale, an original video-game character: an older man in his sixties with short grey hair, lined stern face, upright military bearing. Olive-green army service uniform jacket with rows of small coloured ribbons on the chest, tan shirt and dark tie, olive trousers, peaked service cap with a dark visor and a gold emblem without letters, polished black shoes.
```

### Richard Ellison. губернатор штата Saint-Louis (P6)

```
Governor Richard Ellison, an original video-game character: a man around sixty with neatly combed grey hair, calm tired face, average build. Dark navy tailored suit, crisp white shirt, red tie, a small round lapel pin, black leather shoes; composed statesman posture.
```

### Emily Hart. врач (P7)

```
Dr. Emily Hart, an original video-game character: a woman in her early thirties with long wavy auburn hair, focused kind face. White short-sleeve blouse with a small gold badge on the chest, a black belt, white knee-length skirt, black flat shoes; professional medic, modest and tasteful, not sexualized. When working: blue medical gloves.
```

### Журналист. Core Moon (только в кадрах, без портрета)

```
The journalist, whose face is never shown: seen only from first-person view, as hands, or from behind. Charcoal-grey jacket, black shirt, a simple steel wristwatch on the left wrist, short dark hair from behind.
```

### Второстепенные фигуры

```
Yakuza members: men in plain black suits, white shirts, thin black ties or open collars, short neat haircuts, no visible tattoos, calm and disciplined.
Russian Mafia members: men in dark leather jackets and dark coats over sweaters, heavier build, short haircuts.
The newspaper director: only a dark silhouette of broad shoulders and head, white shirt, dark suit.
```

### Транспорт

Марки названы, чтобы модель поймала силуэт; значки и номера просите убирать.

```
Nissan Cedric Y33: a black 1990s Japanese executive sedan, long and low, square chrome grille, no badges.
Mercedes-Benz E500 W124: a dark navy or black boxy 1990s German luxury sedan, upright grille, wide fenders, no badges.
Police cruiser (Dodge Charger LVPD style): a modern American muscle sedan in black-and-white police livery with a red-and-blue roof light bar, no readable lettering.
S.W.A.T. truck: a black boxy armored police truck with heavy bumpers and small windows, no readable lettering.
Audi RS6 C8: a black low performance station wagon with wide fenders and hidden red-blue lights in the grille, no badges.
Cadillac Escalade: a black full-size luxury SUV with tinted windows, no badges.
Hummer H1: a wide olive-drab military utility vehicle.
Barracks: a large olive-drab army cargo truck with a canvas-covered bed.
Ford E250 ambulance: a white boxy ambulance van with a red horizontal stripe and red-white emergency lights, no readable lettering.
```

---

## 4. Кадры

Формат каждого раздела: где на странице → формат и разрешение → композиция (где оставить пустоту
под текст) → промпт → короткая проверка перед сохранением.

---

### F01. Стрип после дождя

- **Где:** Hero, первый экран
- **Формат:** 16:9 · 1920×1080 или 2560×1440 (+ вертикальная версия F01-m 1080×1920)
- **Композиция:** левые 45% тёмные и пустые, там стоит заголовок; всё действие справа.

```
Night on a wide neon casino boulevard just after rain. Camera at chest height on the sidewalk, 35mm lens, slight low angle looking down the street. The left 45% of the frame is calm and dark: wet asphalt and a shadowed building facade with only faint soft reflections, nothing in focus. On the right: a row of four glossy black 1990s Japanese executive sedans (Nissan Cedric Y33 style, no badges) parked along the curb, raindrops beading on their roofs. Three men in black suits and white shirts stand beside the cars, faces in shadow, one lighting a cigarette. Behind them, giant casino facades glow in red, gold and steel blue, softly out of focus. A single small red paper lantern hangs from an awning above the cars, a quiet accent. Puddles mirror the neon, thin mist drifts. Mood: tense calm before a war.
```

**Проверь перед сохранением:** левая часть действительно пустая и тёмная; фонарь один; на вывесках нет читаемых букв.

#### F01-m. мобильная версия (9:16)

- **Формат:** 9:16 · 1080×1920 → `frames/F01-m.webp`
- **Композиция:** верхние 40% занимают тёмное небо и фасад под заголовок; машины и люди в нижней половине.

```
Vertical composition of the same scene: night on a neon casino boulevard just after rain, seen from the sidewalk at chest height, 28mm lens. The top 40% of the frame is a calm dark night sky and the upper part of a shadowed building, almost empty. In the lower half: the nose of a row of glossy black 1990s Japanese executive sedans (Nissan Cedric Y33 style, no badges) receding along the curb, two men in black suits and white shirts beside them, faces in shadow. A single small red paper lantern glows above them. Wet asphalt in the foreground reflects red, gold and steel-blue neon in long vertical streaks. Thin mist. Mood: tense calm before a war.
```

**Проверь перед сохранением:** тот же seed и тот же облик машин, что в F01; верх кадра свободен.

---

### F02. Кабинет директора

- **Где:** глава 1 «Поручение», фон
- **Формат:** 16:9 · 1920×1080
- **Композиция:** текстовая колонка справа → правые 40% спокойные.

```
Late-night office of a city newspaper director, seen from the visitor's chair across a wide dark wooden desk, first-person view, camera at seated eye level, 28mm lens. Center-left, behind the desk, the director sits in a high-backed leather chair, shown only as a dark silhouette of head and broad shoulders against a tall window; no face visible. Through the window: the out-of-focus neon skyline of a desert casino city. On the desk: a closed thick cardboard case folder tied with string, a brass desk lamp casting a warm pool of light, a cup of cold coffee. At the very bottom edge, the journalist's own hands rest on the desk, charcoal sleeves, steel watch, no face. The right 40% is calm: dark wood-panelled wall in soft shadow, no clutter. Mood: quiet, serious assignment.
```

**Проверь перед сохранением:** у директора нет лица (только силуэт); на папке нет надписей; лица журналиста нет.

---

### F03. Пропуск на стол

- **Где:** глава 1, увольнение (standout: эффект перевода фокуса)
- **Формат:** 16:9 · 1920×1080
- **Композиция:** объект по центру-слева, справа темнота.

```
Close-up on a dark wooden desk at night, 85mm lens, shallow depth of field, camera slightly above desk level. A man's right hand in a charcoal jacket sleeve with a simple steel watch sets down a laminated press badge on a lanyard next to a single typed sheet of paper with a small red ink stamp. The badge shows only abstract shapes and a blurred photo square; the text on the paper is soft and illegible. A warm tungsten desk lamp from the upper left creates a narrow cone of light with floating dust; the rest of the room falls into black. Subject in the center-left; the right side is dark and soft. Mood: a quiet, decisive farewell.
```

**Проверь перед сохранением:** в кадре только рука, лица нет; на бейдже и бумаге нет читаемого текста; кадр резкий (размытие страница делает сама).

---

### F04. Ворота резиденции

- **Где:** глава 2 «Вход», фон
- **Формат:** 16:9 · 1920×1080
- **Композиция:** текст слева → левые 40% спокойные.

```
Night at a private residence on the edge of a desert casino city, first-person view walking up a pale stone driveway, camera at eye level, 24mm lens. In the right half: a modern low concrete villa with a restrained dark wooden gate topped by a small tiled roof, two red paper lanterns glowing on either side. Two guards in black suits and white shirts stand at the gate with hands folded, faces in shadow, watching the viewer. Tall palm trees in silhouette; far on the horizon the warm glow of casino towers. The left 40% is calm: a dark stucco wall and a soft gradient of night sky. Light: warm lantern glow, cool moonlight, faint neon haze. Mood: entering a closed world.
```

**Проверь перед сохранением:** японские детали скромные (ворота и два фонаря, без пагод и сакуры); у охраны нет оружия на виду; лицо журналиста не видно.

---

### F05. Зал оябуна

- **Где:** глава 2, standout-кадр: раскрывается из узкой щели на весь экран
- **Формат:** 21:9 · 2560×1080
- **Композиция:** объект по центру, строгая симметрия.

```
Ultra-wide interior at night: a minimalist room in a modern villa with tatami mats, pale wooden beams and paper sliding screens softly lit from behind. Seen from the back of the room, camera at standing eye level, perfectly symmetric one-point perspective, 35mm lens. At the far end, exactly in the center, a young woman with long straight black hair in a white oversized shirt-dress sits upright and calm behind a low dark lacquered table with a single tea cup, a modest dignified pose. Along both side walls, six men in black suits stand still in two lines, faces neutral and half in shadow. One warm overhead light and soft side glow, deep shadows in the corners. A plain blank hanging scroll behind her. Mood: silent authority.
```

**Проверь перед сохранением:** симметрия; поза Akane сдержанная, без сексуализации; нет мечей, иероглифов и прочего «самурайского» декора.

---

### F06. «Предложение» у Royal Casino

- **Где:** глава 4, день 06.10
- **Формат:** 16:9 · 1920×1080
- **Композиция:** объект справа, в левой части пустая дорога и небо.

```
Dusk at the entrance of a large casino on a desert boulevard, golden-pink sky fading into blue, the casino neon just switching on. Camera across the street at chest height, 50mm lens. On the right: two dark navy boxy 1990s German luxury sedans (Mercedes-Benz W124 E-class style, no badges) roll slowly past the illuminated entrance, rear windows half down, silhouettes of men in dark leather jackets inside staring at the casino. A third identical sedan has stopped at the curb; a tall heavily muscular shirtless Black man with a light beige bandana, tattoos, a gold chain, dark jeans and tan work boots leans against its front fender, arms crossed. Palm trees, a valet stand, long shadows. The left side is calm: empty road and soft sky. Mood: polite threat.
```

**Проверь перед сохранением:** Viktor, обобщённый персонаж, не похож на реальную знаменитость; на вывеске казино нет букв.

---

### F07. Парковка Come-A-Lot после стрельбы (хотспоты)

- **Где:** глава 5 «Доказательная база» (кадр с номерными метками) + карточка дня 07.10
- **Формат:** 16:9 · 1920×1080
- **Композиция:** пять деталей разнесены по кадру (см. список ниже, рядом указано, где на них встанут метки); ничего важного в крайних углах.

```
Night casino parking lot minutes after a shootout, camera raised to about 2.5 metres looking slightly down, 28mm lens, so the ground details are clearly visible. Damp asphalt under orange sodium lamps, a left row of parked cars. Lower left foreground, beside that row: a scatter of brass shell casings glinting next to a painted parking line. Center-left: a black 1990s Japanese executive sedan (Nissan Cedric Y33 style, no badges) with its driver-side window shattered, glass crumbs on the seat and on the door sill. Center-right, slightly lower: a medic woman with long wavy auburn hair, white blouse, white skirt and blue gloves kneels beside a man in a black suit sitting against a car wheel, bandaging his forearm; no blood, no visible wounds; an open orange medical kit beside her. Right background, upper middle: a white boxy ambulance van with a red stripe, rear doors open, red and white emergency lights flashing. Far right edge, lower middle: the lot's only exit, a raised striped barrier arm between two low concrete walls, an empty pole with no camera. Far background: blurred casino neon. Mood: quiet, clinical aftermath.
```

**Обязательно должно быть видно** (в скобках указано, где на странице стоит метка, x/y от 0 до 1):

1. Россыпь гильз у левого ряда машин, внизу слева (≈ 0.22 / 0.80).
2. Чёрный седан с выбитым боковым стеклом, осколки в салоне, центр-слева (≈ 0.40 / 0.52).
3. Скорая (белый фургон с красной полосой), огни, открытые задние двери, справа, выше середины (≈ 0.80 / 0.38).
4. Медик на коленях возле раненого, центр-справа, ниже середины (≈ 0.64 / 0.66).
5. Единственный выезд: поднятый шлагбаум между бетонными стенками, столб без камеры, у правого края (≈ 0.92 / 0.72).

**Проверь перед сохранением:** все 5 деталей на месте; нет крови и ран; на скорой нет читаемых надписей. Если детали встали в другие места, откройте сайт с `?hotspots`, кликните по каждой детали и перенесите координаты в `content/case.js` (глава `evidence` → `hotspots`).

---

### F08. Колонна Nissan Cedric перекрывает бульвар

- **Где:** полноэкранная цитата после хроники (фон под цитатой оябуна)
- **Формат:** 21:9 · 2560×1080
- **Композиция:** горизонтальная, драматичная; в верхней трети тёмное небо под цитату.

```
Ultra-wide panorama at night: an enormous casino boulevard, camera low at knee height in the middle of the road, 24mm lens, symmetric composition. A long line of eight identical glossy black 1990s Japanese executive sedans (Nissan Cedric Y33 style, no badges) is parked bumper to bumper across all lanes, blocking the street, headlights on, beams cutting through light haze toward the camera. Men in black suits stand beside the cars as backlit silhouettes, no faces visible. Casino towers glow softly out of focus behind them; the upper third of the frame is dark night sky. Wet asphalt reflects the headlights in long white streaks. Mood: a show of force without a single shot fired.
```

**Проверь перед сохранением:** машины того же облика, что в F01; верх кадра тёмный и спокойный; нет номеров с читаемыми символами.

---

### F09. S.W.A.T. за бронемашиной

- **Где:** глава 4, день 08.10
- **Формат:** 16:9 · 1920×1080
- **Композиция:** объект слева, в правых ~40% тёмная мокрая улица.

```
Night, heavy rain, a police cordon on a casino street. Camera at chest height, 70mm lens with slight telephoto compression. On the left: a black boxy armored SWAT truck parked at an angle, four SWAT officers in black helmets, balaclavas and plate carriers crouched in cover behind it, rifles pointed at the ground. Beside it, two black-and-white police cruisers (Dodge Charger style, livery without readable lettering) with red and blue roof lights flashing, the strobes reflecting in puddles and rain streaks. Yellow-and-black cordon tape without letters stretched across the foreground. The right 40% is calmer: a dark rain-soaked street fading into blue haze. Mood: controlled tension.
```

**Проверь перед сохранением:** на машинах, броне и ленте нет читаемого текста; оружие опущено, никто ни в кого не целится.

---

### F10. FBI у Four Dragons (хотспоты)

- **Где:** глава 5 «Доказательная база» (кадр с номерными метками)
- **Формат:** 16:9 · 1920×1080
- **Композиция:** пять деталей разнесены по кадру (координаты меток указаны в списке ниже).

```
Afternoon turning to dusk on the forecourt of a large casino with an ornate red-and-gold dragon-themed facade. Camera at chest height, slightly high angle, 28mm lens, so the asphalt is clearly visible. Upper left: the casino's glass entrance doors, two men in black suits standing beside them behind a strip of yellow police tape, faces in shadow. Lower left and bottom center: seven small yellow evidence tent markers spread along the curb next to brass shell casings, any numbers too small to read. Center: a fit man with short brown hair in a navy windbreaker and dark sweater crouches alone, photographing a marker with a DSLR camera, the flash firing a bright white burst. Center-right: a black low performance station wagon (Audi RS6 style, no badges) with hidden red and blue grille lights flashing. Far right background: a black full-size SUV (Cadillac Escalade style) with its rear door open. Cool white work light mixed with warm casino glow.
```

**Обязательно должно быть видно** (в скобках указано, где на странице стоит метка, x/y от 0 до 1):

1. Семь жёлтых маркеров улик вдоль бордюра, внизу слева и в центре (≈ 0.30 / 0.72).
2. Агент FBI со вспышкой камеры, центр (≈ 0.48 / 0.46).
3. Чёрный универсал Audi RS6 с огнями в решётке, центр-справа (≈ 0.74 / 0.44).
4. Чёрный Cadillac Escalade с открытой задней дверью, справа на заднем плане (≈ 0.90 / 0.40).
5. Стеклянный вход в казино, двое охранников в чёрных костюмах за лентой, вверху слева (≈ 0.12 / 0.30).

**Проверь перед сохранением:** все 5 деталей на месте; на маркерах и куртке нет читаемых цифр и букв. Если детали встали иначе, поправьте координаты через `?hotspots` (см. README).

---

### F11. Блокпост армии на Julius Thruway

- **Где:** глава 4, карточка дня 09.10
- **Формат:** 21:9 · 2560×1080
- **Композиция:** широкий план, горизонт низко.

```
Ultra-wide panorama at dawn on a straight desert highway, camera at eye level on the shoulder, 35mm lens. A military checkpoint: concrete barriers and a striped barrier arm across the lanes, an olive-drab Hummer H1 and a large olive canvas-covered army cargo truck parked beside the road, soldiers in desert camouflage and helmets standing guard and checking a single civilian car. Center-right: an older general with short grey hair in an olive service uniform with ribbons and a peaked cap points down the road, giving orders to two officers. The low sun rises behind mountains on the left, long shadows, dust glowing in golden-pink light; the faint outline of casino towers on the far horizon. Mood: the state arrives.
```

**Проверь перед сохранением:** нет надписей на шлагбауме и технике; генерал заметен, но не по центру.

---

### F12. Пресс-конференция губернатора

- **Где:** глава 6 «Чрезвычайное положение», широкий кадр перед указом
- **Формат:** 16:9 · 1920×1080
- **Композиция:** объект в центре-справа, слева размытые силуэты прессы.

```
Daytime press conference in a state government hall, 2 p.m. Camera at seated eye level from the press row, 70mm telephoto lens. Center-right: a grey-haired man around sixty in a dark navy suit, white shirt and red tie stands at a dark wooden podium, speaking firmly, a cluster of microphones in front of him; one microphone carries a plain orange square mic flag without any letters. Behind him, two generic flags on poles (deep blue with a simple gold emblem) and a dark blue backdrop. Foreground left: out-of-focus heads, shoulders and raised cameras of reporters, several white camera flashes bursting. Cool overhead light, warm key light on the speaker. Mood: official and heavy.
```

**Проверь перед сохранением:** на кубе микрофона и подиуме нет букв; флаги вымышленные (не флаг США и не флаг реального штата); у губернатора нормальные руки.

---

### F13. Пустой Стрип в комендантский час

- **Где:** глава 6, фон
- **Формат:** 21:9 · 2560×1080 (или 16:9 · 1920×1080)
- **Композиция:** центр-слева спокойный, под текст; техника в правой трети.

```
Night during a curfew on an empty casino boulevard, camera at eye level in the middle of the road, 35mm lens, symmetric perspective down the street. No civilians, no traffic. Casino facades are dark, neon signs switched off or dimmed, shutters down. Amber sodium street lights cast pools of orange light on damp asphalt. In the right third: two olive-drab army cargo trucks parked across the road behind a concrete barrier, a few helmeted soldiers in silhouette, a single amber flashing beacon. The center and left are calm: wide empty street and soft darkness. Light fog hangs low. Mood: a frozen city.
```

**Проверь перед сохранением:** в кадре нет случайных прохожих и машин; центр-слева пустой.

---

### F14. Интервью в кабинете губернатора

- **Где:** глава 7 «Генеральное интервью», фон
- **Формат:** 16:9 · 1920×1080
- **Композиция:** текст справа → правые 40% спокойные; губернатор слева-по центру.

```
Evening in the governor's office, first-person view from the visitor's chair, camera at seated eye level, 35mm lens. Center-left, across a broad dark desk, a grey-haired man around sixty in a dark navy suit, white shirt and red tie leans slightly forward with hands clasped, mid-answer, calm and tired. In the sharp foreground on the desk: a small black digital voice recorder with a red recording light, an open notebook and a pen; the journalist's hand rests near it, charcoal sleeve, no face. Behind the governor: dark wood panelling, a tall window with deep blue dusk and distant city lights, a flag on a stand in the corner. Warm desk lamp light mixed with cool window light. The right 40% is calm: a shadowed bookshelf and wall.
```

**Проверь перед сохранением:** губернатор тот же, что в F12; лица журналиста нет; на диктофоне нет читаемых надписей.

---

### F15. Возвращение в редакцию

- **Где:** глава 8 «Возвращение», фон
- **Формат:** 16:9 · 1920×1080
- **Композиция:** текст слева → объект справа, левая часть спокойная.

```
Dawn in a newspaper newsroom: an open-plan office with rows of empty desks, dark monitors and a single screen glowing, blinds half open letting in thin bars of pale gold light with floating dust. Right half, in the foreground: a close-up of a man's hands clipping a laminated press badge back onto the chest of the charcoal jacket he is wearing, seen from slightly above and to the side, cropped below the chin so no face is visible; a steel watch on his wrist. A cold coffee cup on the nearest desk. The left side is calm: soft blurred empty desks and window light. Mood: a sober return.
```

**Проверь перед сохранением:** кадр обрезан ниже подбородка; на бейдже и мониторах нет текста.

---

### F16. Стрип на рассвете после войны

- **Где:** глава 9 «Итог», фон
- **Формат:** 21:9 · 2560×1080
- **Композиция:** спокойный кадр, центр свободен под текст.

```
Ultra-wide panorama at dawn on an empty casino boulevard after the conflict, camera very low near the ground in the middle of the wet street, 24mm lens. In the lower-left foreground: a single red paper lantern lying crumpled on its side on the wet asphalt, reflected in a shallow puddle. The street stretches away in symmetric perspective, completely empty, casino neon switched off, pale blue-pink sky. Far away at the vanishing point, a small olive army truck. Thin steam rises from a drain. The center of the frame is calm: soft sky and empty road. Mood: the quiet after.
```

**Проверь перед сохранением:** фонарь один и без надписей; центр пустой; нет людей.

---

### P1–P7. портреты для «Фигурантов»

- **Где:** глава 3 «Фигуранты», линейка портретов
- **Формат:** 2:3 · 1024×1536
- **Композиция:** одинаковая для всех: в полный рост, анфас, ноги у нижнего края, ~8% пустоты над головой, по центру. Ростовую шкалу **не** рисовать, сайт накладывает свою.

Промпт = `STYLE BLOCK` + `PORTRAIT FRAMING` + абзац персонажа из раздела 3.

#### PORTRAIT FRAMING (одинаковый для всех семи)

```
Full-body character portrait, standing front-facing in a neutral relaxed pose, arms down at the sides, looking straight at the camera. The entire figure is visible from head to toe, centered, feet close to the bottom edge of the frame, about 8% empty space above the head. Plain seamless dark charcoal-grey studio wall and floor, no props, no text, no height chart, no measurement lines. Soft even frontal key light with a gentle rim light, a soft shadow under the feet. Camera at chest height with an 85mm lens, no perspective distortion. Same lighting and framing as a character select screen.
```

| Файл | Персонаж | Абзац из раздела 3 | Проверь перед сохранением |
|---|---|---|---|
| `P1` | akane | Akane Moriyama | поза сдержанная, платье скромное, не сексуализировано |
| `P2` | viktor | Viktor Gromov | обобщённое лицо, без сходства с реальным человеком; на татуировках нет слов |
| `P3` | cobalt | «Кобальт» | лицо закрыто балаклавой; на плитоноске нет читаемых букв |
| `P4` | james | Nathan James | надпись на груди нечитаема |
| `P5` | hale | Robert Hale | фуражка и наградные планки на месте, без текста |
| `P6` | ellison | Richard Ellison | тот же облик, что в F12 и F14 |
| `P7` | hart | Emily Hart | тот же облик, что в F07; скромно и профессионально |

**Общая проверка для P1–P7:** один seed; ступни у нижнего края во всех семи кадрах; голова не обрезана;
фон одного и того же тёмно-серого тона.

---

## 5. Необязательно: движение (Wan 2.2)

Можно оживить героя: F01 превращается в бесшовный луп 4–6 секунд. Страница возьмёт `frames/F01.mp4`.
Картинку `F01.webp` всё равно оставьте, она нужна как постер и для мобильных/«reduce motion».

### Как получить бесшовный луп

- **Вариант A (рекомендуется):** шаблон Wan 2.2 **First-Last Frame to Video**, подайте F01 и как первый,
  и как последний кадр. Камера почти статична, движется только атмосфера; луп замыкается сам.
- **Вариант B:** обычный Wan 2.2 Image-to-Video с медленным наездом камеры, затем склейка конца с началом
  через кроссфейд в ffmpeg (команда ниже).
- Разрешение генерации: 1280×720 (14B) или 1280×704 (5B TI2V); 81 кадр при 16 fps (14B) или 121 кадр
  при 24 fps (5B) ≈ 5 секунд. Затем апскейл до 1920×1080.

### Промпт Wan 2.2. F01 (вариант A, без движения камеры)

```
The camera stays almost still with a barely perceptible slow drift, no cuts. Light rain keeps falling steadily, raindrops ripple in the puddles on the wet asphalt, the neon signs flicker softly and their colourful reflections shimmer and wobble, thin mist drifts slowly from left to right, the small red paper lantern sways gently in the wind, cigarette smoke curls up from one of the men. The men and the black cars stay in place. Calm, continuous, cinematic night atmosphere, seamless loop.
```

### Промпт Wan 2.2. F01 (вариант B, медленный наезд)

```
A very slow, smooth push-in toward the row of black sedans on the right, steady dolly movement, no cuts, no shake. Light rain falls, droplets ripple in the puddles, neon reflections shimmer on the wet asphalt, neon signs flicker softly, mist drifts, the red paper lantern sways slightly, one man exhales cigarette smoke. Everything else stays still. Cinematic, continuous single shot.
```

### Промпт Wan 2.2. F13 (необязательно)

```
The camera stays almost still, no cuts. Low fog drifts slowly across the empty boulevard, the amber beacon on the army truck blinks in a steady rhythm, the sodium street lights hum and flicker faintly, a soldier in silhouette shifts his weight, a single sheet of blank paper slides slowly across the asphalt in the wind. No people appear. Quiet, tense curfew night, seamless loop.
```

### Негатив для Wan 2.2

```
camera cut, scene change, shaky camera, fast motion, sudden zoom, morphing faces, distorted cars, cars driving away, new people entering the frame, readable text, watermark, logo, flicker artifacts, strobing, blurry, low quality, oversaturated
```

### Кодирование в `frames/F01.mp4` (H.264, без звука, ≤ 8 МБ, 1920×1080)

Вариант A, просто апскейл и сжатие:

```bash
ffmpeg -i wan_F01.mp4 -vf "scale=1920:1080:flags=lanczos,format=yuv420p" \
  -an -c:v libx264 -preset slow -crf 22 -movflags +faststart frames/F01.mp4
```

Вариант B, склейка конца с началом кроссфейдом 1 с (пример для исходника длиной 5 с;
для другой длины `offset` = длительность − 2):

```bash
ffmpeg -i wan_F01.mp4 -filter_complex \
  "[0:v]scale=1920:1080:flags=lanczos,split[a][b]; \
   [a]trim=start=1,setpts=PTS-STARTPTS[main]; \
   [b]trim=end=1,setpts=PTS-STARTPTS[head]; \
   [main][head]xfade=transition=fade:duration=1:offset=3,format=yuv420p[v]" \
  -map "[v]" -an -c:v libx264 -preset slow -crf 22 -movflags +faststart frames/F01.mp4
```

- Если файл больше 8 МБ, поднимите `-crf` до 24–26.
- Если ролик 16 fps и движение дёрганое, перед кодированием прогоните интерполяцию кадров
  (например, узел RIFE в ComfyUI) до 32 fps.
- **Проверь перед сохранением:** нет склейки или скачка на стыке лупа; машины и люди не «плывут»; нет звуковой дорожки.
