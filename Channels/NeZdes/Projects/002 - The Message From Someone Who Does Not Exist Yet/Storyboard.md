# Мне пришло сообщение от человека, которого ещё нет

## Производственный журнал

2026-12-21T01:20:13.361Z · Операция 015 от 2026-12-21T01:03:03.152Z (UTC), SHA-256 запроса `7eb9759e4133f92c55c6fdb2f2960caad843106fc5f52aa19512acbc7be42d7e`. Первый ответ не сохранён. Сверка перед повтором по разрешению владельца только для этой операции. Подписка 9 300 из 32 026, доступно 22 726, API 9 405 за контрольный период. Изменения обоих счётчиков после 014 равны нулю. Последняя операция в истории совпала с 014, более новых нет. Локально только request.json, ответа и записи 015 нет. Хеши 001–014 сверены. Основание для снятия блокировки — отсутствие списания и записи по всем трём источникам и однократное разрешение владельца. Исходные файлы блокировки сохранены локально в System/Temp/ElevenLabs/NeZdes002-015-010303. Бюджет 4 912, подтверждено 2 763, оценка 015 — 429 кредитов.

2026-12-21T01:20:42Z · Однократная повторная отправка 015 успешна. Совпали хеш запроса и контрольная сумма MP3. Длительность 159,634286 с, списано 429 кредитов, всего 3 192. Сегменты 001–014 сохранены без синтеза.

### Production Render и Export QA · 21 декабря 2026

Владелец утвердил Corrections 02 после адресной проверки 10/10. Три предъявления в Studio, два пакета правок. Проверены контрольные суммы 113 исходных файлов до и после рендера. Позднее добавлена только эта запись в журнал.

- Export/Production.mp4, SHA-256 785f10bb97f166325baa6c34ff47d32902027ce7d06ad0577f7a0eb4d0e8caf9. 680 233 520 байт. Рендер 16:06:09–17:29:51 МСК, 5 022,821 с, 9,092 кадра/с. Полного Preview не было. x264 fast, CRF 18, масштаб 1, два потока рендера. Видео 1920×1080, 30 FPS, 45 668 кадров, 25:22,267. AAC 48 кГц стерео до 25:22,283, конец на 16,333 мс позже видео при допуске 55 мс. Начало синхронно.
- Штатная проверка MP4 пройдена. Все интервалы видеометок равны 1/30 с. Покадровый анализ миниатюр, просмотр середин всех 302 планов, стыков и событий по риску, сравнение с 28 эталонами C01 и C02. На 32374 правильная смена планов. Максимальная серия из 188 одинаковых миниатюр внутри статичного плана 149. Последние 300 кадров оставляют обе зоны свободными. Непрерывного просмотра и прослушивания финального файла не было.
- Звук после AAC −16,95 LUFS, −4,92 dBTP. Полная проверка уровня и сверка с монтажом, выборочное прослушивание около 152 с, включая пик, паузы, стыки и обе замены. Проверены 347 блоков отдельного SRT. Нерешённых S0 и S1 в проверенном объёме не обнаружено.
- Из 178 иллюстраций в 46 листах в монтаже 122. Семь не прошли отбор, 49 заменены за две итерации. На экспорт дополнительных генераций и списаний нет. Итог ElevenLabs 4 094 из 4 912. Стоит проверять второстепенного персонажа по всей последовательности с реквизитом, а голосовые правки слушать в окружении соседних реплик. При возможной пересборке учитывать вставки из Film.tsx и поправку SRT № 87.
- Комплект в Export передан для самостоятельной публикации. Публикация, commit и push не выполнялись.

### Corrections 02 · 21 декабря 2026

Владелец оценил C01 в 9,67/10. Адресная правка C02 сохраняет 302 границы планов, 12 сцен и 45 668 кадров. 122 уникальных иллюстрации с учётом двух составных планов.

- C02-01 и 02. Эталон 71 на 02:29. Новые 181, 182, 183 с листа 46 заменяют 125, 11, 86. В воспоминании 159 заменён на 182 с прежним эффектом flash. Один запуск, из четырёх вариантов исключён 184 из-за фрагмента оправы. Правой рукой пассажир держит поручень, левой стакан. Рисунок 12 со стаканом и белой крышкой сохранён во всех трёх планах. Проверять весь путь предмета и обе руки от плеча до кисти, включая второстепенных персонажей и воспоминания.
- C02-03. Обработка C01 не устранила смену тембра в исходном 004. Отдельный запрос на 53 знака из реплики 87, Alex Bell V1 с исходными настройками. Starter, ставка 0,2, множитель голоса 1, оценка и факт 11. После сохранения ответа HTTP 400 при подтверждении. Штатный --recover без второго POST подтвердил историю, баланс 21 406 → 21 395, статистику API 10 725 → 10 736. Суммарно 4 094 из 4 912. В Alignment.json обновлён учёт bill и контрольная сумма, разметка базовой фонограммы сохранена. Исходный ответ с MP3 и метками в Audio/Receipts/WarningC02.json. Warning.wav оставлен как C01.
- WarningC02.wav заменяет [11143,11254), 163 170 отсчётов 44,1 кГц. Начало локальных меток от 371,643333 с, без изменения темпа, +6,6 дБ с мягким ограничением пиков. Конец последней буквы 374,843 с, служебная точка ограничивается длиной декодированного дубля 3,36 с. После повторного экспорта SRT из базовой фонограммы восстановить старт блока 87 на 00:06:11,643 вместо 00:06:11,743. Сообщение уже показано к началу фразы.
- C02-04. Atmosphere.mp3 дополнительно +1 дБ, всего +2,5 дБ. Полный локальный микс до AAC −16,93 LUFS, −1,89 dBTP. Прослушаны автобус и предупреждение с соседними фразами. Проверены 9 пар кадров, тестовое видео 11049–11384, 347 блоков SRT и 19 пар исходников. Экспортный контроль после утверждения.

## Монтаж

За основу взяты 19 сегментов V1 и глобальные метки Alignment.json. Кадры с нуля, 30 кадров/с, границы таблицы включительно. В Scenes каждому плану соответствуют начальный кадр, номер рисунка, при необходимости постановка и текст. Нумерация рисунков по листам Assets, слева направо и сверху вниз, четыре на лист. Листы 23 и 45 показаны целиком под номерами 89 и 177. L0 — рисунок и монтажная смена состояния. L1 — движение камеры, свет, надписи и предметные вставки. Воспоминания отделены холодной тонировкой.

| № | Сцена | Кадры | Планы | Изображения и постановка |
|---|---|---|---|---|
| 1 | Голос за дверью | 0–2801 | 22 | 1 → 1/msg → 1/close → 2/knock → 2/msg → 89 → 93 → 3 → 169 → 1/wave → 170 → 95 → 77 → 99/eye → 94 → 94/msg → 7 → 7/shelf → 3/close → 137/close → 8 → 138 |
| 2 | Другая лямка | 2802–6419 | 27 | 9 → 123 → 123/close → 10 → 181 → 182/brake → 183 → 138/flash → 126 → 12 → 160 → 158 → 71 → 9/close → 121 → 17/out → 9/wait → 17/msg → 157 → 12/flash → 138/detail → 17/msg → 8/flash → 157/close → 121/close → 95/flash → 182/flash |
| 3 | Почти | 6420–11054 | 30 | 161 → 123 → 162 → 165 → 165/close → 166 → 124 → 167 → 16 → 16/close → 167 → 9/close → 17 → 17/msg → 128 → 18 → 18/right → 19/impact → 17/close → 19/edit → 19/detail → 18/flash → 128/flash → 128/wait → 17/msg → 128/msg → 121/close → 12/flash → 19/flash → 168 |
| 4 | Второй стеллаж | 11055–15509 | 29 | 16/rack → 122 → 122/close → 16 → 165/flash → 16/close → 22 → 22/left → 161/flash → 23 → 23/close → 24/impact → 163 → 164 → 141 → 67 → 27/out → 27/msg → 27/wait → 142 → 143/block → 144/call → 151 → 129 → 29/msg → 132 → 32 → 129/out → 129/msg |
| 5 | Вчера в 22:16 | 15510–22469 | 45 | 130/stamp → 29/close → 33 → 177/coins → 129/draft → 29/out → 33/msg → 32 → 31 → 132 → 177/coins → 129/crack → 130/typo → 32 → 100 → 34 → 140 → 98 → 97 → 96 → 2/knock → 129/split+96 → 102 → 131 → 132/close → 172 → 129/out → 29/msg → 32 → 131 → 132 → 102 → 103/flash → 126/flash → 19/flash → 24/flash → 34/flash → 169/flash → 129/out → 31/msg → 101 → 98/flash → 103/flash → 172 → 132/close |
| 6 | Разговор на кухне | 22470–25340 | 19 | 132 → 109 → 105 → 110 → 111 → 42 → 175 → 106 → 42/close → 65 → 136 → 113 → 154 → 154/keys → 114 → 114/vera → 154/forward → 106 → 111 |
| 7 | Контрольный опыт | 25341–28829 | 24 | 81/red → 84 → 81/shop → 64/receipt → 81/red → 173/out → 44/msg → 154 → 81/red → 42 → 175 → 133/agree → 81/swap → 156 → 81/cap → 81/line → 64/receipt → 81/spot → 107 → 81/blue → 111 → 106 → 118 → 171/wait |
| 8 | Лучший вариант | 28830–32639 | 27 | 154 → 133/msg → 174/msg → 150/flash → 147/flash → 173/msg → 155 → 112 → 64/receipt → 115 → 65 → 136 → 153/out → 112/wait → 153/msg → 134 → 173/msg → 119 → 153/out → 171/reveal → 108/sill → 174/msg → 102 → 120/flash → 119/split+51 → 133/out → 101/msg |
| 9 | Чужая память | 32640–35332 | 20 | 104 → 2/flash → 15/flash → 82 → 101 → 152 → 1/flash → 153/out → 98/msg → 99/flash → 96/knock → 93 → 99/eye → 3/flash → 102 → 101 → 23/flash → 24/flash → 171/msg → 135 |
| 10 | Открытый вопрос | 35333–40857 | 32 | 117 → 174/msg → 149 → 114 → 135 → 108/sill → 133 → 133/out → 112/choice → 118 → 173/out → 104/msg → 149 → 81/blue → 64/receipt → 81/paper → 102 → 65 → 119 → 173/warnings → 134 → 19/flash → 149 → 174/out → 101/msg → 81/paperWide → 119 → 98 → 118 → 120 → 42 → 116 |
| 11 | Ответ | 40858–44213 | 19 | 173/write → 118 → 153/send → 171/last → 112/home → 120/call → 120 → 112 → 145 → 16/flash → 145/close → 146 → 145 → 65 → 107 → 58/photo → 112/home → 63/drawer → 63/drawerClose |
| 12 | Каждое утро | 44214–45667 | 8 | 172 → 172/ring → 148 → 147 → 176 → 61 → 96 → 60/end |

### Непрерывность

До воспоминания о подмене не показывать источник сообщений. Голос за дверью передаёт рассказчик. В глазке пусто. Утром чёрный рюкзак с аккумулятором остаётся дома, в сером еда и перчатки. Стакан и горшок показаны через состояния до и после падения. Рука Веры у коробки, затем провал полки и последствия без показа травмы крупным планом. В больнице и дома правая рука перевязана. Неверный прогноз о тротуаре опровергает газон. Параллельная жизнь появляется лишь после 22:16 в рассказе. Имя героя не раскрывать.

Маркер на столе фиксируется в одной системе координат. После согласия пустое место, синий с повреждённым колпачком, затем синяя линия. Чек подтверждает покупку красного маркера. Красная черта на бумаге и отдельное пятно на столе остаются после замены. В финале меняется решение героя, последствия остаются. Последние 300 кадров 45368–45667 — небо, без значимых предметов в зонах x=160–530 y=330–700 и x=1100–1800 y=300–694. Накладку не экспортировать.

### Происхождение

Сценарий и кастинг предоставил владелец. Озвучка ElevenLabs Starter, сегменты и разметка в Audio. Графика подготовлена встроенным imagegen по Master.png канала и производным листам выпуска. Надписи, маркеры и рисунок экрана создаёт код. Музыкальные фактуры и шумы синтезированы для выпуска без сторонних записей.

### Первая сборка до правок владельца

- 005. После последнего слова в паузе звучало начало следующего «Я». При сборке заглушены последние 150 мс с привязкой к SHA-256. Сверены исходные запросы и прослушан стык. Оригинал сохранён.
- 006. EL-012 применён только после проверки окончания. Конечная точка 222,720 с ограничена длительностью декодированного звука 222,560 с в производной разметке. Повторное списание отсутствует.
- 19 сегментов, 4 083 кредита. При продолжении с 015 повторно использованы 14 сегментов, при сборке все 19. Нет повторных оплат. 347 записей SRT. Микс до экспорта −16,93 LUFS и −1,91 dBTP.
- 12 сцен, 294 плана, 84 из 88 панелей. Проверены середины планов, выборочные границы, обе зоны финала и десять секунд звука из Remotion. После проверки устранены перекрытия лиц экраном и разрыв у кончика маркера, изменённые кадры проверены повторно. Панели около 836 × 470 масштабируются до размера плана. При приёмке оценить резкость и повторы в диалогах. Экспорт ожидает решения владельца.

<details>
<summary>Исходные запросы генерации по порядку листов, общий префикс и продолжения</summary>

```text
Create ONE full bleed cinematic 2D graphic novel storyboard sprite sheet, landscape 16:9 aspect 2048x1152. EXACT 2 columns x 2 rows equal rectangles meeting at dead center, four separate widescreen 16:9 illustrations, absolutely no margins gutters borders lettering text logos symbols or captions. Clear central staging in each panel for cutting apart. Match image 1 adult hero's exact face brown eyes thick wavy chestnut forelock light stubble and ink line cel shaded graphic style, change wardrobe to charcoal crewneck long sleeve, NO scarf. Contemporary Russia. Sophisticated color script, atmospheric textured gouache backgrounds, crisp hand-inked contour, dramatic natural rim lighting, expressive subtle emotion. 
```

Лист 1

```text
Deep petrol blue apartment interior with amber highlights at 3am. Top left: hero in bed jolted awake, cold light of a black smartphone illuminating his face as he reads, back of phone visible. Top right: across dark apartment entry, locked plain dark brown apartment front door with brass peephole and handle, slim amber light under door. Bottom left: extreme closeup man shocked eyes looking sideways, sweat, dramatic blue backlight. Bottom right: rear three-quarter of man cautiously leaning up to the door to listen, no other person.
```

Лист 2

```text
Image 2 continuity. TL empty Russian stair landing, old green plaster, one warm bulb, closed neighbor door, empty. TR sleepless hero sitting against locked door on floor at sunrise. BL entry hallway still life grey backpack on top shelf and black backpack on floor, cold dawn. BR close up open grey backpack containing leather work gloves and a lunchbox.
```

Лист 3

```text
Morning. TL industrial warehouse complex with loading bays at sunrise. TR ageing cream city bus outside on suburban road. BL hero riding crowded bus near rear doors with a LIGHT GREY backpack on BOTH shoulders holding rail. BR paper coffee cup tumbling spilling coffee at feet of passengers closeup, brown work boots.
```

Лист 4

```text
Amber morning industrial warehouse. TL male hero in charcoal shirt repairs cart wheel with wrench, crouches in aisle. TR introduce VERA, distinct adult woman, straight copper red blunt bob bangs, pale freckles green eyes, dark teal sweater holding clipboard among shelves, calm inquisitive. BL Vera and hero talking in staff break room near kettle. BR closeup visibly slanted single grey metal shelf on blue steel rack with boxes tilting precariously.
```

Лист 5

```text
Noon pale blue skies. TL hero looking down at black phone while standing by parked blue sedan at warehouse gates. TR white delivery box van close to low branch beside first floor office window with terracotta flowerpot. BL close shot shattered terracotta flowerpot, plant, soil and dust on GREEN LAWN beside clear pavement. BR closeup hero looking startled and relieved in bright sunshine.
```

Лист 6

```text
Industrial warehouse like image 2. TL hero alone furtive phone call by gate, phone against ear. TR two workers in work clothes running carrying a red first aid kit down aisle. BL Vera from second reference, copper bob teal sweater reaching for cardboard box on blue storage rack with tilted metal shelf. BR aftermath: empty aisle collapsed metal shelf fallen boxes scattered metal parts on concrete, no people.
```

Лист 7

```text
Hospital cool green, injured Vera from reference 2 copper bob freckles dark teal sweater, RIGHT palm and fingers wrapped white gauze throughout. TL insert bandaged right hand on her lap. TR guilty hero alone on corridor bench holding woman's tan handbag. BL close up his remorseful downward gaze in hospital fluorescent light. BR Vera's sad eyes framed in yellow taxi window evening outside hospital.
```

Лист 8

```text
Night at same home as second reference, teal shadows amber streetlights. TL hero staring at black phone standing at window city lights. TR closeup cup of cold tea and loose change on kitchen windowsill. BL lone hero seated bent over at kitchen table under amber light, steam pipes. BR extreme close eye reflecting message glow.
```

Лист 9

```text
Alternate timeline late night deep blue isolated by amber pools of light. TL empty loading dock truck in distance, TR hero moving boxes next to truck. BL closeup keys left in pocket of blue jacket hanging in deserted locker room. BR hero stranded outside dark locked door at common entrance of apartments, tired, his fist poised to knock.
```

Лист 10

```text
Daylight small sunny kitchen pale sage walls, warm oak table. Vera exactly like image 2 copper bob freckles dark teal sweater. Her RIGHT palm and fingers are wrapped in white bandage throughout. TL groceries and medicine blister packs and blank papers on kitchen table, no people. TR Vera attempting paperwork with left hand injured right hand resting. BL hero washing dishes back view. BR wide quiet two-shot hero left and Vera right sitting across from each other, tense.
```

Лист 11

```text
Small sunny sage kitchen. Vera like reference 2 copper bob freckles teal sweater. Tight portrait closeups heads only, hands out of frame. TL Vera hurt and incredulous looking left. TR hero contrite looking right, saying sorry. BL Vera glancing down closed lips, disappointed. BR hero intently looking down at phone, morning light.
```

Лист 12

```text
Small sunny sage kitchen. Vera like reference 2 copper bob freckles teal sweater. RIGHT hand wrapped in white gauze. TL Vera studying black phone, only healthy left hand holding it. TR two black phones face down on wooden table. BL shocked closeup Vera recoiling, green eyes wide. BR Vera standing by window looking away, back view. Golden sunbeams.
```

Лист 13

```text
Alternates phantom fragments. Deep dark petrol indigo, moody pools of amber, ink edges dissolve into paper scraps. TL hero seated in empty bus with BLACK backpack on one shoulder. TR hero alone fading in blue darkness at front door. BL a haunting profile hero fragmented into thin horizontal slivers and negative space. BR near silhouette desperately reaching toward a thin vertical strip of warm light in dark void.
```

Лист 14

```text
Small sunny sage kitchen. Vera like reference 2 copper bob freckles teal sweater, her right hand bandaged in white. TL Vera holding up small narrow white receipt in healthy left hand questioning hero. TR hero stunned sits motionless staring ahead. BL hero raising black phone as if to smash it but hesitating. BR Vera closeup looking left gently encouraging him. Amber late afternoon sun.
```

Лист 15

```text
Epilogue warm hopeful. TL hero at warehouse office writing incident report on paper seen from behind. TR freshly repaired LEVEL empty blue steel shelving unit in warehouse. BL peaceful sleeping hero at home in bed night. BR sun rising over apartment roofs, dawn sky luminous, no people.
```

Лист 16

```text
Warm oak wood kitchen table small sunny sage kitchen. TL overhead view table wood grain fills frame, corner of cup at top right, sun window shadow. Rest completely EMPTY for props. TR plain tea cups cream and charcoal standing close on table. BL empty open wooden desk drawer top down fills frame. BR unmarked blank receipt white narrow paper protruding out of brown wallet. No people.
```

Лист 17

```text
Image 2 is Vera. Hospital details only: TL close crop of injured RIGHT hand and two fingers fully wrapped together in opaque white gauze resting on teal sweater sleeve, no face. TR empty clinical waiting room, pale green. BL hero STANDING holding tan handbag and black smartphone, anguished in hospital corridor. BR sad closeup of Vera through yellow taxi window, perfect uninjured face, copper bob, teal sweater, NO facial marks, NO bruises, NO face bandages.
```

Лист 18

```text
Morning urban bus, male hero grey backpack on both shoulders. TL man passenger in cap holding paper coffee cup in crowded bus. TR male hero laughing nervously. BL hero steadying middle aged passenger by shoulder inside bus. BR still life black backpack with black power bank visible in open side pocket at home.
```

Лист 19

```text
Afternoon interior at apartment, Vera from image 2 copper bob green eyes teal sweater. Portraits mostly head and shoulder with hands out of frame. TL hero and Vera in profile look at each other across kitchen table serious. TR hero pensive in window reflection. BL Vera with tear in one eye, wounded expression. BR resigned hero looking up with soft hopeful smile.
```

Лист 20

```text
Blue apartment at night from image 2. TL macro brass peephole surrounded by wood grain with small reflection of an eye. TR closed door's handle and keyhole in silhouette floor level glow. BL tight profile of hero whispering alone in dark hallway. BR outside establishing shot of Soviet apartment block at night, one single amber light in ocean of unlit windows.
```

Лист 21

```text
ONLY environments, absolutely NO PEOPLE, NO HERO, NO BODY PARTS, no objects in center of any panel. Sunlight with soft shadows and graphic novel texture. TL top down flat view EMPTY uninterrupted honey oak kitchen tabletop texture with NO OBJECTS, all wood. TR same with white sheet of paper and small red ink dot on paper. BL low angle closed urban rusty apartment entrance door in autumn at night. BR completely empty mechanical hardware stationery shop aisle, colorful art supplies shelves.
```

Лист 22

```text
TL insert elderly passenger grey coat sleeve holding takeaway coffee in a crowded morning bus, no face. TR same coffee paper cup in mid air in crowded bus. BL tired hero stands on roadside at night at a bus stop black phone turned off. BR at home, after several months hero in charcoal shirt smiles with relief talking on phone at ear in his apartment window, evening.
```

</details>

## Правки 01 · повторное предъявление

По оценке владельца первая версия условно принята на 9,15 из 10. Утверждение рендера ожидается отдельно. Исходные сценарий, настройки и оплаченные записи сохранены.

- C01-01–03, 07, 08. Взгляд вдоль оси глазка, ручка на правом краю двери, глухая стена слева, стук на внутренней площадке и фигура со спины вместо дефектной кисти. Окно спальни не относится к прихожей.
- C01-04. В сегменте 004 голос Alex Bell не менялся. Начало предупреждения поднималось до 151–152 Гц, затем высота падала примерно до 100 Гц. В Warning.wav скорректированы высота и спектр начала с плавным выходом, кадры [11143,11254). Стандартную запись на этом участке приглушает Film.tsx.
- C01-05, 06, 09, 10. Рубли и клавиатура отрисованы кодом. В истории отказа адресат «Начальник». Свой телефон Веры светло-сиреневый, её попытка набрать сообщение на аппарате героя показана с прежним экраном.
- C01-11, 15. Корпус, перо, фактура колпачков и скол переработаны. Пятно на столе отдельно от красного следа на бумаге. След виден также на фразе около 21:11 и при взгляде на стол в 22:11.
- C01-12. Shelf.wav, кадры [43565,43640). Начало слова «по́лка» взято из записи Alex Bell около 979,4 с, окончание исходной фразы сохранено с ослаблением второго слога. Обе локальные вставки PCM 44,1 кГц покрывают ровно заменяемый интервал. При изменении исходной озвучки повторно проверить позиции и состав вставок. 19 исходных MP3 и Narration.mp3 сверены по SHA-256, новых списаний нет.
- C01-13, 14. Из 84 прежних рисунков оставлены 39, 45 выведены из монтажа. Добавлены 84 новых, всего 123. 302 плана, 304 появления с учётом двух составных планов. 14 рисунков используются от пяти раз против 21 в первой версии. Чаще всего повторяется фон предметного эксперимента (12 планов). Из кухни Веры виден зелёный двор. В финале сохранена исходная панорама.
- C01-16. Границы изменены локально по Alignment.json. Проверены 347 блоков SRT и совпадение полного текста без пробельных различий. Сдвига следующих сцен нет.
- C01-17. У 001 и исходной 002 одинаковые листы RGB PNG 1672 × 941, вёрстка 204% и срез краёв. Уменьшено максимальное базовое приближение с 1,45 до 1,19. Одиночные рисунки 89 и 177 используют весь лист. В Studio установлен Fit, в коротких проверках H.264 использован масштаб 1, CRF 18, fast, два потока рендера. Отдельных прокси для Studio нет.
- C01-18. Atmosphere.mp3 поднята на 1,5 дБ. Сведение дорожек по всей длине выпуска до AAC даёт −16,96 LUFS и −2,14 dBTP. Показатели финального файла предстоит проверить после утверждения.
- C01-19. Состояние всех последних 300 кадров неизменно. Кадры 45368 и 45667 идентичны исходной заставке. Позиции элементов платформы проверит владелец.
- Шесть коротких тестов с границами включительно — 540–689, 11100–11309, 24570–24674, 26865–26954, 32355–32414, 43530–43679. В ускоренном просмотре при смене листа старая картинка на мгновение получала новую обрезку. В Studio следующий план теперь загружается заранее в отдельном элементе. Проверены контрольные суммы шести кадров рендера после изменения. Проверены кадры каждого плана и дополнительные состояния после правок. При сравнении важны одинаковые номера кадров, особенно при смене состояний предметов. Опыт выпуска показывает, что в ведомости повторов фон с изменяемыми предметами стоит учитывать отдельно от повторов портретов.

<details>
<summary>Правки 01 · запросы для листов 23–45</summary>

Для листов 24–44 перед индивидуальным заданием использован общий текст.

```text
Generate a new full bleed landscape 16:9 storyboard sheet, precise 2x2 grid like reference, four equal widescreen panels meeting at exact center no borders. Match supplied graphic novel 2D mixed media exactly, fine crisp inks, warm amber edges against rich teal shadows. Same young man wavy dark brown hair slight stubble black charcoal sweater, Vera when specified copper bob with bangs freckles dark teal sweater. Ordinary residential blocks, NEVER landmarks churches spires or Kremlin, no text, logos, numerals or captions.
```

Лист 23

```text
Single full bleed 16:9 horizontal illustration, absolutely no panels. Match supplied graphic novel 2D mixed media exactly, fine crisp inks, warm amber edges against rich teal shadows. Same young man wavy dark brown hair slight stubble black charcoal sweater, Vera when specified copper bob with bangs freckles dark teal sweater. Ordinary residential blocks, NEVER landmarks churches spires or Kremlin, no text, logos, numerals or captions. Extreme tight profile detail, hero looking directly THROUGH a tiny brass peephole from inside his apartment, his open brown EYE is PRESSED to the brass eyepiece at eye level, eyelashes almost touching. Camera tangent to wood surface showing exact alignment from side. Wood door is vertical plane at right edge, nose rests alongside, no hands. Dark blue wall, no window.
```

Лист 24

```text
Interior apartment night, EXACT same brown door as upper right reference, solid dark blue wall to left with coat hooks, intercom on right. Absolutely NO windows anywhere. TL waist-height closeup brass horizontal lever extending LEFT from vertical lockplate beside right door seam, NO FLOOR visible. TR hero sitting on floor against blue wall and coat hooks beside closed door, pale dawn reflected from off screen, head below handle. BL hero stands listening in same hallway, one ear against door, no peephole in shot. BR hero knocking with closed fist on brown door INSIDE a shared stairwell, peeling two tone green cream walls iron railing stairs and single ceiling lamp, no outdoors.
```

Лист 25

```text
TL macro on ring of apartment keys dangling from navy work jacket in empty locker room at night. TR closeup hero feeling empty jacket pockets on dingy green painted communal apartment stairwell landing. BL empty interior concrete staircase peeling two tone green and cream walls, iron railing, lit bulb, closed brown door. BR view towards night shift loading bay empty industrial truck yard with golden pools of light, no people.
```

Лист 26

```text
TL hero fading into abstract dark blue mist, back view, shoulders only, light slit in distance NO hands. TR fractured reflection of same hero in dark glass night. BL hero alone on dark empty bus seen from behind. BR an empty chair at a dark table dramatically lit dust motes, ethereal fragment of an unreal life.
```

Лист 27

```text
Vera kitchen warm day, sage cabinets, window onto leafy green trees only, never city. TL Vera in profile filling forms with left hand, right palm wrapped in white gauze resting on table. TR very close on Vera accusing look to right, freckles and green eyes, leaves behind. BL Vera sad eyes down, warm side light. BR Vera standing at window back to viewer looking at leafy courtyard.
```

Лист 28

```text
Vera kitchen warm morning, sage cabinets, windows show only leafy trees. TL groceries medicines forms on oak table. TR hero seen behind washing dishes sink. BL waist-up two shot worried hero left speaking to Vera right at table with mugs, her injured right palm wrapped white. BR close up steaming mugs and sunlight across table, no hands.
```

Лист 29

```text
Vera kitchen amber day with sage cabinets. Windows show only soft green leaves. TL Vera on left and hero right both reading HIS matte black phone together in his hand, dual cameras. TR reverse shot down onto two phones face DOWN side by side on wood table, matte black dual cameras and pale lavender with vertical dual camera bump, no logos. BL Vera holding tiny cream receipt with left hand up to hero. BR Vera with freckles thoughtful gentle smile to left, face only.
```

Лист 30

```text
Vera kitchen late afternoon golden light sage green cabinets, any windows show only soft green leaves. TL man with strong resolve raising black phone overhead about to smash it, tense, alone. TR closeup hero alone looking up earnestly at Vera offscreen. BL hero face reflected in glass catching light, green leaves only. BR extreme wide from hall both at table exhausted. No landmarks.
```

Лист 31

```text
Daytime at work in factory warehouse, blue steel racks, no injury. TL hero on left third, chest up studying black dual camera phone, behind him plain warehouse metal gate, room right for overlay. TR same man hiding behind mesh fence speaking into phone. BL repairman hero fixing jammed cart wheel with spanner. BR Vera taking a mug from office shelf before accident.
```

Лист 32

```text
TL packed city bus elderly man with takeaway coffee standing at rear doors, hero beside him wearing gray backpack. TR tight macro on grey backpack two straps over black sweater from behind amidst crowd. BL startled hero wide eyes looking at something falling in full sunlight by leafy tree beside blue sedan. BR wide street industrial block, blue parked sedan, small flower pot on first floor windowsill leafy overhanging branch, midday BEFORE van arrives.
```

Лист 33

```text
TL profile night hero on LEFT side at home contemplating cracked black dual camera phone, deep blue shadow right. TR night closeup on dim kitchen window ledge, one glass cold amber tea with teabag right, empty dark space left, no coins. BL empty night kitchen, old pipes and radiator, shadows. BR night interior hero thoughtfully sitting by window ordinary apartments out of focus, exhausted eyes.
```

Лист 34

```text
Golden day plain sage kitchen cupboards, only greenery through windows. TL closeup hero leaning on table, black dual lens phone in view, face on LEFT THIRD of image, leave right half empty. TR profile from behind his shoulder staring down, hands offscreen. BL hero extreme closeup eyes suddenly terrified by realization looking down. BR Vera stern side profile saying no, facing LEFT, light through hair.
```

Лист 35

```text
TL morning hero kneels packing grey backpack with lunch box on blue wall coat rack hall no window. TR black backpack alone in hall, powerbank poking from side pocket, no window. BL bus interior packed man laughs nervously holding yellow rail, drab buildings through glass. BR hero in night grey factory eating a sandwich alone on crate.
```

Лист 36

```text
TL chest up hero waiting alone in hospital hallway looking down at tan lady bag on knees, no windows. TR sunset taxi backseat Vera copper bob looking back in sorrow right hand in white gauze in lap, leafy residential neighborhood. BL thoughtful hero walks away along wet sidewalk lit by plain apartment windows. BR empty bus stop at night wet pavement and headlamps.
```

Лист 37

```text
TL hero sitting at warehouse desk writing a report viewed over shoulder, window shows warehouses. TR daylight hero closeup regretful eyes down at desk. BL same hero asleep in dark bedroom with warm lamp light, generic apartments through window. BR cozy medium hero in bed answering call, golden day, lush tree through window.
```

Лист 38

```text
TL expressionistic view through cracked mirror of hero confronting his own silhouette, no hands. TR night warehouse blue racks still standing symmetrical aisle. BL first person looking down at bus stop wet asphalt shoes night. BR surreal still life a floating steel key near dark blue wood door fading into shadow, amber rim.
```

Лист 39

```text
TL hero left third sits reading black phone on oak table at warm day kitchen, distressed, looking down. TR Vera copper bob right hand gauze and hero lean together peering at his screen on table. BL Vera copper bob holds mug to lips with healthy left hand, other hand below frame. BR close animated Vera jerks back startled, both hands below frame. Sage cabinets, tree leaves outside, no architecture.
```

Лист 40

```text
TL close daylight silhouette of powerbank in side pocket of black bag on blue wall hall bench, no window. TR shoulder portrait hero laughing nervously ALONE inside bus grey backpack both straps on, standing. BL old man coffee cup slips from his hand on bus, hero in background. BR insert small coffee splashes on leather work boot on bus floor.
```

Лист 41

```text
Warehouse and hospital, no landmarks. TL Vera in office with inventory clipboard smiling, before injury, no bandage. TR two people eating lunch in breakroom before injury, Vera and man. BL cold hospital waiting room empty chairs. BR closeup on two bandaged fingers of female hand resting on teal cloth, white gauze.
```

Лист 42

```text
TL closeup healthy Vera listening at office, before injury, serious, no injury. TR hero quietly telling her bad news at work closeup, blue warehouse racks. BL empty clockless break room view kettle and ceramic mug, paper checklist, blank. BR man at noontime carrying lunch paper bag back through industrial gate.
```

Лист 43

```text
No characters, quiet domestic scenes. TL night intimate view of only closed dark brown apartment door from inside with coat rack immediately left on solid dark blue wall, brass lever on right edge points left, intercom on right. no window. TR from inside apartment macro looking under this door tiny sliver of light across floor, no handle visible. BL kitchen with green cabinets, close up warmly lit amber oak table with shadows of leafy branches, clear empty center. BR night hazy city without landmarks through rain streaked window, one grid of apartment lights in blue darkness.
```

Лист 44

```text
Warm kitchen in leafy courtyard, leafy shadows and green cabinets. TL hero on left third, firm expression, black phone low out of frame, looks down, dark cabinets on right for overlay. TR same hero close side profile on left, lit by pale glow looking down at unseen phone in horror, empty right half. BL silent Vera worried face looking down. BR close-up decision moment hero eyes closed exhaling, strong side light.
```

Лист 45

```text
Single full bleed 16:9 horizontal illustration, absolutely no panels. Match supplied graphic novel 2D mixed media exactly, fine crisp inks, warm amber edges against rich teal shadows. Same young man wavy dark brown hair slight stubble black charcoal sweater, Vera when specified copper bob with bangs freckles dark teal sweater. Ordinary residential blocks, NEVER landmarks churches spires or Kremlin, no text, logos, numerals or captions. Dedicated macro still life, overhead oblique view, NO people. Worn wooden tabletop fills entire image. On RIGHT third glass of cold black tea with tea bag string. LEFT HALF empty smooth dark wood grain of SAME horizontal table surface, all the way to bottom. Warm lamplight pool centre left, cool blue night reflections on tea. Absolutely NO coins, no writing. No wall, no window visible. Camera directly at tabletop, table covers entire frame.
```

</details>

### Лист 46 · Corrections 02

Референсы 71, 125, 86, 159, 12. Постановка для одного листа из четырёх панелей в стилистике первого референса. В переполненном утреннем автобусе мужчина около 55 лет с сединой у висков, тёмными усами, в оливково-коричневой куртке, клетчатой рубашке и с ремнём через плечо. Без очков и головного убора. Справа герой с серым рюкзаком. Слева вверху пассажир с поручнем в правой руке и ребристым стаканом с белой крышкой в левой. Справа вверху торможение и стакан выскальзывает. Слева внизу летящий стакан, крышка отделяется. Справа внизу воспоминание с низкого ракурса, вариант исключён.
