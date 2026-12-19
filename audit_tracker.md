
### [Волна 3 | Проход 16/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/audio.ts`, `src/game/engine.ts`, `src/components/SilkBar.tsx`, `src/components/HUD.tsx`, `src/components/DesktopControls.tsx`
- **Суть правок и ожидаемый эффект:** В `audio.ts` добавлен лимитер частоты триггеров (`canTriggerSfx`) для боевых и UI-звуков (`playHit`, `playArrow`, `playWaterSplash`, `playMenuHover`, `playOrderAck`) и отключение графа узлов по `onended`, что убирает аудиоклиппинг и утечку WebAudio-узлов в массовых боях. В `applyGraphicsSettings` (`engine.ts`) на пресете `'low'` отключаются `renderer.shadowMap.autoUpdate` и проходы постобработки `bloomPass.enabled = false`. Компоненты `SilkBar`, `QuestTracker`, `HUD` и `DesktopControls` обёрнуты в `React.memo` со статическим `COMPOSURE_INDICES`, уменьшая избыточные перерисовки интерфейса.
- **Проверка инвариантов:** Звуковые события, переключатели настроек графики и все панели HUD работают штатно; 74/74 unit-теста, `tsc --noEmit` и `npm run build` пройдены без ошибок.

### [Волна 3 | Проход 17/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/audio.ts`, `src/game/rules.ts`
- **Суть правок и ожидаемый эффект:** В `audio.ts` однотипные одноосцилляторные свип-эффекты (`playMenuClick`, `playJump`, `playArrow`, `playOrderAck`, `playFrostNova`, `playWoodLatch`, `playMechClick`) объединены в общий приватный метод `playFreqSweep` с обязательным отключением узлов по `onended`, а шумовые эффекты `playThunderClap`, `playParchmentRustle` и `playDistantThunder` также получили `onended` очистку узлов графа. В `rules.ts` добавлена проверка длины `world.seenUnitKinds?.length === _seenUnitKindsSet.size` для защиты кэша от внешних сбросов массива на том же объекте `world`, а замыкание `compactIds` в `stepWorld` вынесено в статический хелпер `compactAliveUnitIds` без аллокаций на каждом тике смертей.
- **Проверка инвариантов:** Все звуковые вызовы, видимость юнитов в бестиарии и очистка выделения/групп работают идентично; 74/74 unit-теста, `tsc --noEmit` и `npm run build` пройдены чисто.

### [Волна 3 | Проход 18/18 | Инструкция: 3D.txt (Optimaze)]
- **Измененные файлы:** `src/game/models.ts`, `src/game/particles.ts`, `src/game/engine.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Завершена художественно-процедурная доработка всех 40/40 сущностей каталога `object_catalog.md`. В `models.ts` добавлены 8 кешируемых через `regSharedGeo` процедурных геометрий (`p3_pickaxe_blade`, `p3_cleaver_blade`, `p3_sickle_blade`, `p3_wing_feather`, `p3_ram_prow`, `p3_kokoshnik_gable`, `p3_quartz_crystal`, `p3_fish_trap`), усилены силуэты всех оставшихся юнитов (Приоритет 2: `kholop`, `spirit_wolf`, `bear_ally`, `refugee`, `caravan_cart`, `kostnoy_griden`, `morovik`, `zhevka`, `upyr`, `volkolak`, `volkodlak`, `striga`, `goose_interceptor`, духи и осадные машины), всех построек (Приоритет 3, включая подкосы, фонарь, весы и рулоны ткани купеческой лавки `merchant`) и ресурсных жил/пропов (Приоритет 4). В `particles.ts` быстрые частицы вытягиваются по вертикальной скорости (`speedStretch`), а в `engine.ts` добавлено мерцающее звёздное поле неба (`buildSkyDome`), усилены блики волн и береговая пена (`nav-water-v2`), повышена читаемость лучей света (`sunShafts`) и профилированы крылья воронов (`env:ravenWing`).
- **Проверка инвариантов:** Все 40/40 пунктов `object_catalog.md` закрыты; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `npm run build` пройдены без ошибок, а визуальная и консольная проверка в Chromium (титульный экран `1440x900`, игровой процесс `1440x900` и `390x844`) подтвердила чистоту рендера и отсутствие ошибок/предупреждений в консоли.


## Цикл 2: Волны 1–3 (18 проходов)

### [Волна 1 | Проход 1/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/biomes.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `groundHeightAtForChapter` (`biomes.ts`) вычисления `Math.hypot` заменены проверками квадратов расстояний (`rSq > rimStart * rimStart`, `dSq < 18.49`) с вычислением `Math.sqrt` только внутри радиусов кромки карты и мостов — это устраняет подавляющее большинство лишних квадратных корней на горячем пути рельефа, передвижения и частиц при сохранении математической идентичности. В `engine.ts` исправлена очистка GPU-буферов `InstancedMesh` в `disposeDynamicObjectGeometries` и добавлен единый хелпер `disposeObjectGroup` в `dispose()` для полной очистки дочерних геометрий/материалов тактических маркеров (`rallyMarkerGroup`, `buildPreviewGroup`, `bossTelegraphMesh`) и удаления корневых групп из сцены.
- **Проверка инвариантов:** Логика высот ландшафта, управление, React/Three.js разделение и звук не затронуты; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены без ошибок.

### [Волна 1 | Проход 2/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `emitHudSnapshot` (`engine.ts`) внедрено кэширование и dirty-проверки для `abilities`, `hero2Abilities`, `activeHeroAbilities`, `quests`, `activeDialogues`, `availableHeroes`, `controlGroups`, `workerPriorities`, `idleWorkerIds` и `minimapBuildings` с использованием вспомогательных методов `syncAbilityArrayCache`, `syncQuestArrayCache` и `syncDialogueArrayCache`. Это сохраняет неизменные ссылки объектов и массивов между тиками 10 Гц и существенно снижает GC-нагрузку и лишние перерисовки React-мемоизированного HUD.
- **Проверка инвариантов:** Потребление/кулдауны умений, квесты, диалоги, состав отрядов и миникарта отображаются идентично; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены без ошибок.

### [Волна 1 | Проход 3/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `syncMeshesToWorld` и `updateEffects` (`engine.ts`) вынесена ширина шкалы HP (`rig.hpBg.userData.barW`) и узел реликвии (`mesh.userData.gemObj`) в однократный кэш, переиспользован локальный объект `uStats`, `Math.hypot` заменён на `Math.sqrt`, а далёкие за экраном костры и пламя/кристаллы построек (`> 50` единиц от фокуса) исключены из по-кадрового пересчёта тригонометрии. В обработчиках pinch-жестов (`onPointerDown`/`onPointerMove`) и командах выделения (`handleLeftClickSelect`, `handleGroupSlot`, `selectAllCombatUnits`, `selectWorker`) устранены аллокации `Array.from` и цепочек `.filter().map()`.
- **Проверка инвариантов:** Выделение двойным кликом, жесты зума на сенсорных экранах, циклическое переключение рабочих и визуальные эффекты работают без изменений; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 1 | Проход 4/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/rules.ts`
- **Суть правок и ожидаемый эффект:** В `rules.ts` убраны горячие `.filter().sort()` и вложенные выделения массивов: в `issueMoveOrder` подсчёт `frontCount` вынесен за пределы цикла по юнитам (вместо повторного `.filter()` для каждого юнита отряда), в `execute_strike`, `findNearestNodeForRole`, `setWorkerRole` и `issueGatherOrder` цепочки `.filter().sort()` заменены однопроходными сканами по квадрату расстояния (`dx * dx + dz * dz`) с заменой `Math.hypot` на `Math.sqrt`, включая основной боевой шаг `stepWorld`.
- **Проверка инвариантов:** Строения отрядов, авто-назначение холопов, добивающий удар Добрыни и симуляция боя работают идентично; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены без ошибок.

### [Волна 1 | Проход 5/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/cloakCloth.ts`, `src/game/textures.ts`
- **Суть правок и ожидаемый эффект:** Проведён инженерный аудит Волны 1 при полном сохранении художественных ассетов из `object_catalog.md` и без касания аудио-движка. В `cloakCloth.ts` предвычислены квадраты длин связей (`restHSq`, `restVSq`, `restD1Sq`, `restD2Sq`) и буферы синусов/косинусов по столбцам (`sinUScratch`, `cosUScratch`), что убирает ~1200 повторных умножений и сокращает число вызовов `Math.sin` со 110 до 22 на кадр при абсолютно идентичной физике ткани. В `textures.ts` буферы высот и шума в `buildHeightGrid` переведены на переиспользуемые скретч-буферы (`_coarseScratch`, `_heightScratch`).
- **Проверка инвариантов:** Симуляция плащей героев/магов и генерация PBR-карт нормалей/шероховатости работают без регрессий; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 1 | Проход 6/18 | Инструкция: 3D.txt (Optimaze)]
- **Измененные файлы:** `src/game/engine.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Проведён художественно-процедурный апгрейд первых 2 пунктов новой секции `object_catalog.md` с помощью составного объединения геометрий (`mergeSculptedParts` на базе `mergeGeometries` из `BufferGeometryUtils`). В `engine.ts` заменены примитивы снарядов (`buildArrowProjectileGeo`, `buildBoltProjectileGeo`, `buildMagicOrbGeo`) на точёные стрелы с наконечником и 3-лопастным оперением, четырёхгранные осадные болты и рунические кристаллы заклинаний. Тактические маркеры (`bossTelegraphMesh`, `rallyMarkerGroup`, `buildPreviewGroup`) переработаны в рунический сигил удара босса, знамя с точёным древком, копьём-лунницей и волнистым ласточкиным полотнищем, а также объёмный срубный силуэт предпросмотра постройки с угловыми скобами.
- **Проверка инвариантов:** Освещение, физика ткани, звук и логика боя не нарушены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто, визуальная проверка в headless Chromium (`1440x900`) подтвердила чистый рендер знамён/мира без ошибок и предупреждений в консоли.

### [Волна 2 | Проход 7/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/fog.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `fog.ts` в `paintFogDisc` вынесены инвариантные делители `invCellSize`, `halfCell` и `xGridOrigin` из цикла по строкам, а в `updateFogOfWar` мировые модификаторы обзора (`stoyankaVisionMult`, `blizzardActive`, `isNight`) вычисляются однократно на шаг вместо пересчёта для каждого юнита и здания. В `engine.ts` запись RGBA-текселей тумана войны в `updateFogTexture` переведена на 32-битный доступ `Uint32Array` (`fogTexData32` с предвычисленными `FOG_PX_*`), а снимок тумана для миникарты в `emitHudSnapshot` заменён кольцом из 3 предвыделенных буферов (`_minimapFogBuffers`) с пересборкой ресурсов миникарты только при реальном открытии новых зон или сбросе карты.
- **Проверка инвариантов:** Обзор тумана войны, маскировка/обнаружение стелс-врагов, миникарта и аудио не нарушены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены без ошибок.

### [Волна 2 | Проход 8/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/campaignRules.ts`, `src/game/objectives.ts`
- **Суть правок и ожидаемый эффект:** В `campaignRules.ts` в `burnTaintAroundUnit` и `tearBannerAroundUnit` вызовы `Math.hypot` заменены на квадраты расстояний; в `stepChapterMechanics` введены переиспользуемые скретч-списки `_sacredStonesScratch` и `_rescuableScratch`, что сводит повторные вложенные переборы юнитов для священных камней, рыбаков (гл. 2) и беженцев (гл. 3) к одиночным проходам без аллокаций. В `objectives.ts` циклы `for..of` и цепочки `.some()` / `.find()` в `getCombatSupplyUsed`, `getCombatUnitCount`, `advanceTutorialProgress` и `computeCurrentObjective` переведены на прямые индексные циклы без выделения замыканий на тике 10 Гц.
- **Проверка инвариантов:** Захват священных камней, спасение рыбаков/беженцев, цепочка обучения и приоритеты текущих целей не изменились; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 2 | Проход 9/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/particles.ts`, `src/game/models.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `particles.ts` (`PooledParticleSystem`) добавлена константа `_DEAD_PARTICLE_MATRIX` для обнуления погасших частиц без пересчёта матриц, а пересчёт матриц активных частиц переведён на прямую запись матрицы поворота Эйлера (без `Quaternion`/`Euler` коллбэков и лишнего вызова `Math.hypot` в `spawnDirectionalSparks`). В `models.ts` добавлена функция `disposeSharedUnitGeometries()`, вызываемая из `GameEngine.dispose()` (`engine.ts`) для гарантированной очистки всех кешированных `regSharedGeo`-буферов GPU при размонтировании сцены без затрагивания скульптурных ассетов.
- **Проверка инвариантов:** Силуэты и материалы всех юнитов/построек, вытяжение частиц по скорости (`speedStretch`) и звук не изменены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены без ошибок.

### [Волна 2 | Проход 10/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`, `src/game/ktx2Assets.ts`
- **Суть правок и ожидаемый эффект:** В `engine.ts` реализована привязка цели теневой камеры направленного света (`keyLight`) к сетке текселей карты теней (`shadowTexel = 56 / shadowSize`), что устраняет мерцание и «ползание» краёв теней при плавном движении камеры; при изменении размера карты теней принудительно выставляется `shadowMap.needsUpdate = true`, а циклы переключения видимости эффектов в `applyGraphicsSettings` переведены на индексные `for`. В `ktx2Assets.ts` закешировано число настроенных слотов (`configuredCount`) без повторных вызовов `Object.keys()`, усилена фильтрация URL-схем (`javascript:`, `vbscript:`, `data:text/html`), а ключ кэша текстур учитывает `srgb`/`repeatX`/`repeatY`.
- **Проверка инвариантов:** Стабильность теней, переключение графических пресетов (`low`/`medium`/`high`/`cinematic`), асинхронный конвейер KTX2 и звук не нарушены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 2 | Проход 11/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/App.tsx`, `src/components/GameHud.tsx`, `src/components/MusicCarousel.tsx`, `src/components/DesktopControls.tsx`
- **Суть правок и ожидаемый эффект:** Проведён инженерный аудит Волны 2 (UI-слой и сохранение ассетов/аудио). В `App.tsx` обработчики `handleToggleFullscreen`, `handleSaveBattle`, `handleLoadBattle`, `handleNextChapter`, `handleRestart` и `handleReturnTitle` обёрнуты в `useCallback`, чтобы не сбрасывать `React.memo` у `GameHud` на каждом снимке HUD (10 Гц). В `MusicCarousel.tsx` компонент обёрнут в `React.memo`, в `DesktopControls.tsx` статические списки построек и пустых улучшений вынесены в константы уровня модуля (`BASE_BUILD_OPTIONS`, `FORTIFIED_BUILD_OPTIONS`, `EMPTY_UPGRADES`), а в `GameHud.tsx` заменены временные массивы `.filter()` на прямые счётчики.
- **Проверка инвариантов:** Все 42/44 ассета `object_catalog.md` и аудио-движок не тронуты; горячие клавиши, выбор глав/режимов и все панели HUD работают идентично; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 2 | Проход 12/18 | Инструкция: 3D.txt (Optimaze)]
- **Измененные файлы:** `src/game/engine.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Выполнен художественный апгрейд мостов и частокола заставы (позиция #3 из `object_catalog.md`). Добавлена функция `mergeSculptedPartsTextured()` с сохранением и планарной проекцией UV для текстурированных материалов дерева и камня (`timber`, `stone`). Построены и закешированы через `getEnvGeo` скульптурные геометрии мостов (`buildBridgeDeckGeo` с параболическим камбером настила и арочными балками, `buildBridgeAbutmentGeo` с трапециевидными устоями и контрфорсами, `buildBridgeRailGeo`, `buildBridgePostGeo` с резными славянскими кронштейнами-коньками и `buildBridgeLanternCageGeo` со светящимся ядром) и частокола (`buildPalisadeStakeGeo` — точёное бревно с четырёхгранным рубленым остриём и верёвочной обвязкой).
- **Проверка инвариантов:** Проверка в headless Chromium (`1440x900`, `http://localhost:3000?autostart=1`) подтвердила чистый рендер моста, настила, перил, фонарей и устоев без артефактов и с 0 ошибок/предупреждений в консоли; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто; позиция #3 отмечена `[x]` в `object_catalog.md`.

### [Волна 3 | Проход 13/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/kinematics.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `kinematics.ts` добавлены хелперы `dampAlpha` и `dampWithAlpha` для предвычисления экспоненциального коэффициента сглаживания, а в `computeCameraRecoilImpulse` вызов `Math.hypot` заменён на проверку `lenSq` и обратный корень `1 / Math.sqrt(lenSq)`. В `engine.ts` (`syncMeshesToWorld`, `applyRigBrowOffset`, `applyRigHandCurl`) коэффициенты `d14`..`d24` вычисляются ровно один раз за кадр вместо сотен повторных вызовов `Math.exp` на каждого юнита, проверки типов `FLYING_UNIT_KINDS` / `NO_SWIM_UNIT_KINDS` / `CASTER_UNIT_KINDS` вынесены в `Set`, удалены неиспользуемая переменная `swimPaddlePhase` и повторное обращение к `UNIT_STATS[u.kind]`.
- **Проверка инвариантов:** Биомеханика конечностей, мимики, крыльев, ткань плащей Verlet и все 43/44 ассета `object_catalog.md` / аудио-движок не изменены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 3 | Проход 14/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/rules.ts`
- **Суть правок и ожидаемый эффект:** В `findTargetForUnit` для большинства юнитов без приоритетных модификаторов (`!isGoose && !isBacklineHunter`) сравнение целей переведено на квадраты расстояний без вызова `Math.sqrt` на каждом кандидате; в `rebuildBuildingCache` добавлен счётчик `_aliveMonolithCount`, исключивший повторный обход `world.buildings` перед спавнером волн; в `stepWorld` подсчёт `aliveWorkersCount` объединён с циклом поиска Чернавы, а расчёт длины траектории снарядов освобождён от `Math.hypot`. В `castHeroAbility` (11 AoE-проверок способностей) и при разрушении кургана циклы `for..of` и вызовы `Math.hypot` заменены на прямые индексные циклы с проверкой квадрата расстояния.
- **Проверка инвариантов:** Приоритеты целей гуся-перехватчика/упырей/стриг, радиусы способностей героев и баланс волн полностью сохранены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 3 | Проход 15/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/persistence.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `persistence.ts` введена внутренняя функция `buildSavePayload`, что избавило `saveWorldToStorage` от лишнего обратного `JSON.parse` после сохранения в `localStorage`; добавлено ограничение диапазона глав `[1..12]` в `deserializeWorld` и цикл `getMaxUnlockedChapter` вместо spread-оператора. В `engine.ts` (`rebuildBiomeEnvironment`) функция `isClearZone` и генератор зарослей папоротника переведены с `Math.hypot` и `.some()` на прямые проверки квадратов расстояний (экономия ~8000 вызовов `Math.hypot` на старте главы), а `.forEach()` для деревьев и валунов заменены на прямые индексные циклы.
- **Проверка инвариантов:** Расстановка леса, валунов и подлеска вдоль рек и дорог, а также формат сохранений не изменились; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 3 | Проход 16/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `rebuildBiomeEnvironment` заменены на прямые индексные циклы `.forEach()` для папоротников, камыша, мелкой поросли/осколков и дымки, а проверки близости к мостам и монолитам в генераторах камыша и рассеяния переведены на квадраты расстояний; для `fernMesh`, `reedMesh` и `scatterInst` добавлены явные флаги `instanceMatrix.needsUpdate` / `instanceColor.needsUpdate`. В кадре обновления FX (`updateEnvironmentFx`) поиск героя объединён в единый проход по `world.units` вместе с поиском босса, а в `disposeDynamicObjectGeometries` добавлена защита `!g.userData.isEnvShared` от повторного освобождения общих геометрий окружения.
- **Проверка инвариантов:** Все шейдерные эффекты качания листвы, полярное сияние, освещение героя/монолитов и 43/44 ассета `object_catalog.md` сохранены; `74/74` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто.

### [Волна 3 | Проход 17/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`, `src/game/rules.ts`, `src/game/models.ts`
- **Суть правок и ожидаемый эффект:** Проведён финальный инженерный аудит Волны 3 (`tsc --noEmit --noUnusedLocals`, проверка отсутствия `: any`/`console.log` и сохранности аудио-движка). Удалены неиспользуемые импорты (`dampValue`, `getBoxGeo`, `getConeGeo`, `getCylGeo` в `engine.ts`, `CHAPTERS` в `rules.ts`) и мёртвые локальные переменные `scale` в `models.ts` (`boss_leshy`, `boss_vodyanoy`) без изменения каких-либо пропорций, ассетов или звуковых триггеров.
- **Проверка инвариантов:** Все 43/44 ассета `object_catalog.md` и `src/game/audio.ts` не затронуты; `tsc --noEmit --noUnusedLocals`, `74/74` unit-тестов (`tsx --test`), `lint_applet` и `compile_applet` пройдены без единого предупреждения или ошибки.

### [Волна 3 | Проход 18/18 | Инструкция: 3D.txt (Optimaze)]
- **Измененные файлы:** `src/game/engine.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Реализован финальный 3D-апгрейд пограничных дольменов и дальнего горизонта (`44/44` в `object_catalog.md`). Коробчатые плиты заменены на составные скульптурные геометрии: семигранный ступенчатый алтарный цоколь, наклонные точёные менгиры с контрфорсными валунами (`buildDolmenMenhirPillarsGeo`), профилированная арочная перемычка с замковым камнем-клином и роговыми навершиями (`buildDolmenKeystoneLintelGeo`), бипирамидальный кристалл-печать с рунным гало и тремя парящими осколками (`buildDolmenSealCrystalGeo`), а также согласованный силуэтный LOD-прокси (`buildDolmenProxyGeo`). Дольмены ориентированы к центру карты, подключены к пульсации `this.archRunes`, а для инстансов гор и дальнего леса (`mountainInst`, `outerPineInst`) проставлены явные `needsUpdate`.
- **Проверка инвариантов:** Все `44/44` пункта `object_catalog.md` отмечены `[x]`, `src/game/audio.ts` не изменён; `compile_applet`, `lint_applet`, `tsc --noEmit --noUnusedLocals`, `74/74` unit-тестов (`tsx --test`) и визуальная проверка в headless Chromium (1440×900 и 390×844, 0 ошибок и 0 предупреждений в консоли) пройдены чисто.


## Цикл 3: Волны 1–3 (18 проходов)

### [Волна 1 | Проход 1/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/fog.ts`, `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `fog.ts` убрано создание замыкания `pushDetector` внутри `rebuildStealthDetectors` (прямая запись в переиспользуемый пул детекторов с индексным курсором), а проверка плаща Велеса вынесена в быстрый хелпер `hasVelesCloak` с ранним выходом при пустом инвентаре и кешированием длин массивов в циклах `updateFogOfWar`. В `engine.ts` метод `getActiveHeroKind` переведён с вызова `getAvailableHeroes` (выделявшего временный массив) на однопроходный поиск живого героя без аллокаций, а в `updateFogTexture` добавлена проверка длины `gridOk` для быстрого индексирования сетки.
- **Проверка инвариантов:** Туман войны, обнаружение стелс-юнитов, определение активного героя в HUD и звуковой движок (с рандомизированным стартом/порядком треков из `musicOrder.ts`) работают без изменений; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 1 | Проход 2/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/textures.ts`
- **Суть правок и ожидаемый эффект:** В генераторе процедурных PBR-карт `buildHeightGrid` (`textures.ts`) устранены по-пиксельные замыкания `sampleCoarse` и `fastPulse`, а также 12 строковых проверок `mode === ...` внутри каждого пикселя. Индексы строк грубого шума (`mRow0`, `mRow1`, `midRow0`, `midRow1`, `furRow0`, `furRow1`) и все инвариантные по `v` тригонометрические термы (`plankRow`, `plankSeam`, `weftTerm`, `lamShift`, `brigVEdge` и др.) вынесены на уровень строки сканлайна `y`, а выбор материала переведён на числовой `switch (modeId)` через `PBR_MODE_ID`.
- **Проверка инвариантов:** Все 12 процедурных PBR-текстур нормалей и шероховатости дают математически идентичный рельеф при старте; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 1 | Проход 3/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/rules.ts`
- **Суть правок и ожидаемый эффект:** В `rules.ts` функции `getHero`, `getHero2` и `getHeroByKind` используют предсобранный малый список героев `_playerHeroes` во время активного шага `stepWorld` (или прямой индексный цикл вместо `.find()`), а `getAvailableHeroes` переведена на индексный цикл. В `moveTowards`, `applyDamageToUnit` и `spawnWave` вызовы `Math.hypot` заменены на проверку квадрата расстояния и `Math.sqrt`, а поиск квеста `shadow_patrol` и фильтрация монолитов/детинца в `spawnWave` переведены на прямые проходы без выделения замыканий и промежуточных массивов.
- **Проверка инвариантов:** Логика движения, отбрасывания, спавна волн и авто-воскрешения Лады осталась идентичной; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 1 | Проход 4/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/campaignRules.ts`, `src/game/meta.ts`
- **Суть правок и ожидаемый эффект:** В `campaignRules.ts` механика спасения беженцев в главе 6 переведена с квадратичного полного сканирования `world.units` на переиспользуемый скретч-буфер `_rescuableScratch` (полный пропуск проверок при отсутствии несобранных беженцев), а в `ringVecheBell` `.find()` заменён на прямой индексный цикл. В `meta.ts` добавлены предсобранные индексные карты `STOYANKA_BY_ID`, `GEAR_BY_ID` и `CHAPTER_BY_ID` для O(1)-доступа в `upgradeStoyankaBuilding`, `buyVelesGear`, `equipHeroGear` и `recordChapterVictory`, а перебор `Object.entries` в `recordChapterVictory` заменён на прямой обход ключей.
- **Проверка инвариантов:** Спасение беженцев в гл. 6, вечевой колокол в гл. 11, кузница/стоянка и сохранения мета-прогресса работают идентично; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены без ошибок.

### [Волна 1 | Проход 5/18 | Инструкция: Super.txt]
- **Измененные файлы:** `audit_tracker.md` (аудит без ненужных правок рабочего кода Волны 1)
- **Суть правок и ожидаемый эффект:** Проведён строгий инженерный аудит Волны 1 (файлы `fog.ts`, `textures.ts`, `rules.ts`, `campaignRules.ts`, `meta.ts`, `musicOrder.ts`, `engine.ts`). Подтверждено отсутствие `: any`, отладочных `console.log`, неиспользуемых локальных переменных (`tsc --noEmit --noUnusedLocals`) и сохранность всех `44/44` готовых скульптурных ассетов `object_catalog.md` и замороженного после рандомизации треков `src/game/audio.ts`.
- **Проверка инвариантов:** `tsc --noEmit --noUnusedLocals`, `compile_applet` и `79/79` unit-тестов (`tsx --test`) пройдены без ошибок и предупреждений.

### [Волна 1 | Проход 6/18 | Инструкция: 3D.txt]
- **Измененные файлы:** `src/game/models.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Проведён скульптурный апгрейд строительных лесов застройки (`scaffoldGroup`, пункт 1 из новой очереди `object_catalog.md`). В `models.ts` добавлены `mergeSculptedPartsTextured` и три кешируемых через `regSharedGeo` билдера (`buildScaffoldOakGeo`, `buildScaffoldTimberGeo`, `buildScaffoldLashingsGeo`): угловые точёные стойки с башмаком, врубкой и заострённой макушкой (`LatheGeometry`), выносные опоры и гнутые X-раскосы (`CatmullRomCurve3` + `TubeGeometry`), приставная плотницкая лестница, продольные балки/перила и 3-дощатый настил мостков со скосами (`ExtrudeGeometry`) и двойные пеньковые вязки на узлах (`TorusGeometry`), что сократило число draw-call'ов лесов с 8 примитивов до 3 текстурированных мешей с тенями.
- **Проверка инвариантов:** Проверка в headless Chromium (`1440x900`, `http://localhost:3000?autostart=1`) с размещением строящейся вежи подтвердила чистый рендер лесов, лестницы, настила и вязок при 0 ошибок и 0 предупреждений в консоли; `79/79` unit-тестов (`tsx --test`), `tsc --noEmit` и `compile_applet` пройдены чисто; позиция отмечена `[x]` в `object_catalog.md` (`45/47`).

### [Волна 2 | Проход 7/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** Оптимизированы покадровые методы `updateCamera` и `updateEffects` в `engine.ts`. В `updateCamera` расчёт тряски камеры (`Math.sin`/`Math.cos`/`Math.random`) пропускается при нулевой травме (`trauma <= 1e-4`), а `sin(camYaw)` и `cos(camYaw)` вычисляются один раз. В `updateEffects` анимация `mistMeshes` отсекается на пресете `'low'`, при невидимом меше и за дистанцией 70 ед. от камеры; инвариантные параметры `ravens`, `totemSunRings` и `archRunes` вынесены из циклов, а спавн погоды на титульном экране переиспользует найденного за один проход героя вместо повторного `getHero(world)`.
- **Проверка инвариантов:** Тряска камеры, отдача, полёт воронов, погодные эффекты, освещение героя/монолитов и аудио не изменены; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 2 | Проход 8/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** В `syncMeshesToWorld` (`engine.ts`) вынесены инвариантные коэффициенты поворота (`turnLerp`, `velLerp`), `worldElapsed` и `isPlayingPhase`, объединено обнаружение телеграфа босса (`telegraphBoss`) в основной обход юнитов (устранён повторный скан `world.units`), а обновление масштаба теневых дисков, корневых узлов и тела (`lastDiscAirY`, `lastRootScale`, `unitBodyScale`) выполняется только при реальном изменении высоты/масштаба. В `onPointerMove` пороги перетаскивания заменены с `Math.hypot` на проверку квадрата расстояния.
- **Проверка инвариантов:** Телеграфы боссов, тени под юнитами в прыжке, выделение рамкой, сенсорные жесты и аудио не изменились; `tsc --noEmit` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 2 | Проход 9/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/cloakCloth.ts`, `src/game/particles.ts`, `src/game/kinematics.ts`
- **Суть правок и ожидаемый эффект:** В `cloakCloth.ts` (`createCloakVerletState`) длина от корня плаща переведена на проверку квадрата расстояния без лишнего `Math.hypot`, а в `stepCloakVerlet` вынесены инвариантные параметры шага и разделены закреплённые связи (`r === 0`) от свободных (`r >= 1`), что устранило вызов замыкания `solveConstraintPair` и ветвление `pinA`/`pinB` на каждой итерации. В `particles.ts` удалена лишняя запись в нечитаемый слот `activeListPos`, а в `kinematics.ts` (`computeQuadrupedGait`) переиспользованы предвычисленные `sn` и `cStride` без повторных вычислений.
- **Проверка инвариантов:** Симуляция ткани плащей, пул частиц, биомеханика четвероногих юнитов и звук работают идентично; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 2 | Проход 10/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/components/StoyankaModal.tsx`, `src/components/BestiaryModal.tsx`, `src/components/ChoiceInterludeModal.tsx`, `src/components/SettingsModal.tsx`, `src/components/MobileControls.tsx`, `src/components/GameHud.tsx`
- **Суть правок и ожидаемый эффект:** Модальные окна и панели управления (`StoyankaModal`, `BestiaryModal`, `ChoiceInterludeModal`, `SettingsModal`, `MetalSwitch`, `MobileControls`) обёрнуты в `React.memo`; статические справочники и массивы опций (`STOYANKA_TABS`, `GEAR_BY_ID`, `GEAR_BY_SLOT`, `BESTIARY_BY_CATEGORY`, `CH10_PATH_KEYS`, `TOUCH_MODES`, `RELIC_IDS`, `WORKER_ROLES`, `FORMATIONS`, `PATTERN_KEYS`, `EASTER_EGG_BY_ID`, `formatTime`) вынесены на уровень модулей, в `StoyankaModal` и `BestiaryModal` добавлен `useMemo` для наборов снаряжения и статистики убийств/пасхалок, а в `GameHud` стабилизированы колбэки через `useCallback` и убраны промежуточные `.filter()` квестов на каждый 10 Гц тик.
- **Проверка инвариантов:** Все модальные окна, вкладки, мобильная панель, горячие клавиши 1–4, звуковые триггеры и `data-testid` работают идентично; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 2 | Проход 11/18 | Инструкция: Super.txt]
- **Измененные файлы:** `audit_tracker.md` (инженерный аудит Волны 2)
- **Суть правок и ожидаемый эффект:** Проведён строгий аудит всех правок Волны 2 (`engine.ts`, `cloakCloth.ts`, `particles.ts`, `kinematics.ts` и 6 UI-компонентов). Подтверждено полное отсутствие `: any`, `console.log` и неиспользуемых переменных (`tsc --noEmit --noUnusedLocals`), сохранность всех 45/47 готовых 3D-ассетов из `object_catalog.md` и нетронутость `src/game/audio.ts`.
- **Проверка инвариантов:** `tsc --noEmit --noUnusedLocals`, `compile_applet` и `79/79` unit-тестов (`tsx --test`) пройдены без ошибок и предупреждений.

### [Волна 2 | Проход 12/18 | Инструкция: 3D.txt]
- **Измененные файлы:** `src/game/models.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Выполнен скульптурный апгрейд пламени костров, жаровен и факелов (`makeVolumetricFire`, позиция `46/47` в `object_catalog.md`). Заменены 5 простых примитивов (`_sharedCoalBedGeo`, `_sharedFlameTongueGeo`, `_sharedFlameHaloGeo`) на три общие кешированные через `regSharedGeo` и `mergeSculptedPartsTextured` геометрии: резной восьмигранный очаг со скрещёнными обугленными поленьями и углями (`buildFireEmberCradleGeo`), 5 спирально закрученных языков пламени на кривых `CatmullRomCurve3` + `TubeGeometry` вокруг центрального S-образного ядра `LatheGeometry` (`buildFireFlameTonguesGeo`), и тюльпановидный венец тепловой дымки с 3 языками искр (`buildFireHeatCrownGeo`), что также снизило число draw-call'ов на огонь с 5 до 3.
- **Проверка инвариантов:** Проверка в headless Chromium (`1440x900`, `http://localhost:3000?autostart=1`) подтвердила чистый рендер жаровен детинца, вежи и тотемов без единой ошибки/предупреждения консоли; `tsc --noEmit --noUnusedLocals`, `compile_applet` и `79/79` unit-тестов (`tsx --test`) пройдены чисто, пункт отмечен `[x]` в `object_catalog.md` (`46/47`).

### [Волна 3 | Проход 13/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/models.ts`
- **Суть правок и ожидаемый эффект:** Оптимизированы утилиты геометрии и освобождения ресурсов в `models.ts`: в `dispose()` удалён лишний колбек `mats.forEach` в пользу индексного цикла; в `mergeSculptedPartsTextured` исключено ненужное клонирование и немедленное удаление неиндексированных геометрий (`src.index ? src.toNonIndexed() : src` с условным `src.dispose()`); в `getTorusGeo` и `makeSlavicHelm` убраны аллокации шаблонных строк в быстром пути для стандартных параметров (`tau`, `1.00`).
- **Проверка инвариантов:** Визуал всех 46/47 обновлённых 3D-ассетов, кэш общих геометрий, очистка ресурсов и аудио не изменились; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 3 | Проход 14/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/engine.ts`
- **Суть правок и ожидаемый эффект:** Устранены лишние `Math.hypot` и промежуточные поиски в горячих обработчиках ввода и рендера `engine.ts`: `onPointerDown`, `handleLeftClickSelect`, `dispatchUnitContextOrder`, `handleSmartPcTouchTap` и `getOptimalTitleAngle` переведены на сравнение квадратов расстояний и прямой выбор ближайшего юнита без `.find()`/`.entries()`; в `dispose()` добавлен явный `this.projectileMeshes.clear()`, подтверждена очистка материалов `groundRingPool`/`impactDecalPool` и всех 11 слушателей в `cleanupListeners()`.
- **Проверка инвариантов:** Выделение рамкой и кликом, умные приказы, обзор камеры титульного экрана, полёт снарядов, декали и аудио работают идентично; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 3 | Проход 15/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/uiState.ts`
- **Суть правок и ожидаемый эффект:** Оптимизированы геометрические и UI-утилиты в `uiState.ts`: `clampStickDelta` и `pickRadialSectorIndex` переведены с `Math.hypot` на сравнение квадратов расстояний с быстрым выходом, а `computeRadialWheelPositions` и `computeSvgSectorPath` используют модульные константы `DEG_TO_RAD`/`RAD_TO_DEG` и предвычисленные `cos`/`sin` без создания внутренних замыканий и массива сегментов. Проведены контрольные ревизии `biomes.ts`, `persistence.ts` и `objectives.ts` — подтверждено отсутствие лишних аллокаций и циклов.
- **Проверка инвариантов:** Расчёт секторов кругового меню, джойстика, шкалы HUD, высот ландшафта, сохранений и квестов работает идентично; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 3 | Проход 16/18 | Инструкция: Super.txt]
- **Измененные файлы:** `src/game/rules.ts`
- **Суть правок и ожидаемый эффект:** Оптимизированы горячие функции и команды в `rules.ts`: `canPlaceBuilding` и `triggerHeroJump` переведены с `Math.hypot` на сравнение квадратов расстояний; `buyRelicFromMerchant` заменён с цепочки `.filter().sort()` на однопроходный поиск ближайшего живого героя с открытым слотом; в `autoDistributeWorkers` убраны повторные обходы построек, двойной `.reduce()` и `.forEach()`; в `stopSelectedUnits` добавлен `Set` при групповом выборе, а `grantHeroXp` переиспользует `_playerHeroes` из кэша шага без аллокаций массива.
- **Проверка инвариантов:** Проверка размещения зданий, покупка реликвий в лавке Велеса, прыжок Воеводы, распределение холопов, остановка отряда и опыт героев работают идентично; `tsc --noEmit --noUnusedLocals` и `79/79` unit-тестов (`tsx --test`) пройдены чисто.

### [Волна 3 | Проход 17/18 | Инструкция: Super.txt]
- **Измененные файлы:** `audit_tracker.md` (инженерный аудит Волны 3)
- **Суть правок и ожидаемый эффект:** Проведён строгий инженерный аудит всех правок Волны 3 (`models.ts`, `engine.ts`, `uiState.ts`, `biomes.ts`, `rules.ts`). Подтверждено полное отсутствие `: any`, `console.log` и неиспользуемых локальных символов (`tsc --noEmit --noUnusedLocals`), сохранность всех 46/47 готовых 3D-ассетов из `object_catalog.md` и неизменность `src/game/audio.ts`.
- **Проверка инвариантов:** `tsc --noEmit --noUnusedLocals`, `compile_applet` и `79/79` unit-тестов (`tsx --test`) пройдены без ошибок и предупреждений.

### [Волна 3 | Проход 18/18 | Инструкция: 3D.txt]
- **Измененные файлы:** `src/game/models.ts`, `src/game/engine.ts`, `object_catalog.md`
- **Суть правок и ожидаемый эффект:** Завершена позиция `47/47` в `object_catalog.md` — скульптурный апгрейд тактических колец, ударных декалей и аур юнитов. В `models.ts` добавлены кешируемые через `regSharedGeo` и `mergeSculptedPartsTextured` билдеры `buildSelectionRingGeo` (кольцо выделения с 4 кардинальными копейными шевронами и 4 диагональными ромбами с сохранением UV-текстуры) и `buildBuffSunWheelGeo` (двойной обод с 8 вращающимися лучами коловрата). В `engine.ts` добавлены `buildGroundShockRingGeo` (ударная волна с двойным кольцом, 8 зубцами и 4 рунами) и `buildImpactCraterSigilGeo` (звёздчатый кратер-сигил с 8 лучами разлома и 8 осколками) для `sharedRingGeom` и `sharedImpactDecalGeom` без увеличения числа draw-call'ов.
- **Проверка инвариантов:** Проверка в headless Chromium на десктопе (`1440x900`) и мобильном экране (`390x844`) с активацией `selectionRing`, `buffRing` и `Perun's Clap` (`groundRingPool` + `impactDecalPool`) подтвердила чёткий рендер всех 4 новых геометрий, отсутствие z-fighting и 0 ошибок / 0 предупреждений консоли; `tsc --noEmit --noUnusedLocals`, `compile_applet`, `lint_applet` и `79/79` unit-тестов пройдены чисто (`47/47` в `object_catalog.md`).

