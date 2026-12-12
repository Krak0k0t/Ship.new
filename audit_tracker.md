# Audit & 3D Upgrade Tracker

### [Волна 1 | Проход 1/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/cameraFeedback.ts`, `src/game/signatureMoments.ts`, `src/game/settings.ts`, `src/game/abilities.ts`, `src/game/sailingPhysics.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Устранены покадровые GC-аллокации в `requestAnimationFrame`: добавлены zero-allocation методы `stepHitstopAndTraumaInto`, `computeCameraShakeSampleInto`, `stepAbyssalEyeStateInto`, `computeSeaMeshAnchorInto`, `stepAbilityStateInPlace`, `stepShipStateInPlace`, `resolveShipPairCollisionInto`, `resolveStaticObstacleCollisionInto` с переиспользованием scratch-объектов в `NavalGymScene.ts`.
- Убрано создание промежуточных объектов и замыканий в горячих циклах симуляции/VFX: переведен `emitFoamParticle({ ... })` на скалярный `emitFoam(...)` во всех 14 точках вызова; введены пулы объектов `freeFloatingTextPool`, `freeFlashRingPool`, `freeWakeNodePool`; заменен строковый ключ `${a}:${b}` в `enemyPairCooldowns` на числовой хэш `min * 65536 + max`; заменены `.filter(...).length`, `.find(...)` и временные массивы `[-1, 1]` на прямые циклы.
- Ожидаемый эффект: снижение давления на GC и устранение микрофризов во время интенсивного боя и шторма.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, схемы управления (Touch, Mouse, Keyboard, Gamepad), хитбоксы, физические параметры, квесты и сценарий не нарушены; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 1 | Проход 2/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/shipBuilder.ts`
**Суть правок и ожидаемый эффект:**
- Внедрен батчинг статической геометрии через кэшируемый `mergeSharedPartGeometries` (`mergeGeometries`): объединены медная обшивка и бархоуты корпуса (36 draw calls -> 3 на каждом корабле), кормовые иллюминаторы и рамы (15 -> 3 у игрока, 6 -> 2 у врагов), неподвижные элементы бортовых пушек — крышки портов, винграды, цапфы, брюки (18–30 -> 2–3 на корабль), носовой/кормовой декор, шлюпка, трапы, кнехты, клетки фонарей `buildLanternCage` (6 -> 1 draw call на клетку), ограждения маяков/жаровен (15 -> 1), мерлоны морского форта (8 -> 1) и рога плавающих мин (7 -> 1).
- Заменены оставшиеся некэшированные `new THREE.BoxGeometry`/`CylinderGeometry`/`TorusGeometry`/`ConeGeometry`/`MeshBasicMaterial` в `buildCorsairShip`, `buildSeaFortress` и `buildFloatingMineBuoy` на разделяемые кэши (`getSharedGeo`, `getSharedBasicMat`, `getSharedHeadlandBiomeMats`, `getSharedShipStaticMats`).
- Отключен покадровый пересчет матриц (`matrixAutoUpdate = false`) для статических поддеревьев кораблей (`midDetailGroup`, `fineDetailGroup`, корпус, палубы, мачта, реи), маяков/мысов, форта и далеких скал горизонта (`stacksMesh`).
- Ожидаемый эффект: радикальное сокращение количества draw calls (сотни в бою) и CPU-времени обхода графа сцены без изменения силуэта и визуальной детализации.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, анимируемые части (паруса, откат орудий, штурвал, башня форта, маяк, команды) остались подвижными, управление и хитбоксы не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 1 | Проход 3/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/oceanMaterial.ts`, `src/audio/navalAudio.ts`, `src/scene/assetLoader.ts`, `src/scene/horizonWorldVfx.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `oceanMaterial.ts` устранено дублирование расчетов волновых тригонометрических функций и выборки rogue-волны между `OCEAN_VERT_NORMAL` и `OCEAN_VERT_POS` (переиспользование вычисленных `sin/cos`, высоты и производных вдвое снизило нагрузку на вершинный шейдер океана; обновлен `customProgramCacheKey` -> `twilight-corsair-ocean-v14`); добавлен переиспользуемый `_scratchHorizonColor` в `setActTheme` и кэширование `sin/cos` ветра и курса в `update()` без лишнего `.normalize()`.
- В `navalAudio.ts` убраны аллокации `AudioBuffer` и посимвольные циклы при каждом выстреле, всплеске, взрыве, клике/ховере UI и грозе: введен общий кэшируемый `sharedNoiseBuffer` (`createNoiseSliceSource`) и кэшируемые буферы `cachedPreCrackleBuffer` / `cachedThunderClapBuffer` с очисткой в `dispose()`.
- В `assetLoader.ts` добавлено кэширование `KTX2Loader` текстур по URL и параметрам с полной очисткой в `disposeCachedProceduralAssets()`, а в `NavalGymScene.ts` убрано дублирующее перевыполнение прогрева текстур в `warmupExtra`.
- В `horizonWorldVfx.ts` переведены статические узлы дальних маяков, блоков точек блокады, фронтов шторма и инстансных групп бочек/обломков/остовов на `matrixAutoUpdate = false`, а сборка силуэта остова переведена на `mergeGeometries`.
- Ожидаемый эффект: снижение нагрузки на GPU/шейдеры воды, отсутствие GC-пиков от WebAudio при залпах и ускорение обхода графа сцены.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, звуковая и визуальная обратная связь океана и штормов полностью идентична, управление и хитбоксы не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 1 | Проход 4/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`, `src/App.tsx`, `src/components/GameHud.tsx`, `src/components/MainMenu.tsx`, `src/components/HUD.tsx`, `src/components/TuningDock.tsx`, `src/components/HeadingChronometerTape.tsx`, `src/components/BrassCorners.tsx`
**Суть правок и ожидаемый эффект:**
- В `NavalGymScene.ts` добавлена дедупликация снимков `emitHud()` через `areHudSnapshotsEqual` (с проверкой `offscreenTarget`, `tideState`, `waveBounty` и скалярных полей), сбросом `hudEmitTimer = 0` при ручном вызове `emitHud()` и заменой `.find()` на прямой цикл поиска босса без замыкания. Идентичные состояния больше не вызывают лишних `setHud()` в React.
- В `NavalGymScene.dispose()` добавлена полная очистка пулов и рабочих коллекций (`freeFloatingTextPool`, `freeFlashRingPool`, `freeWakeNodePool`, `freeProjectileObjs`, `freeProjSlots`, `instBurstPool`, `instSplinterPool`, `foamPool`, `shoalSpots`, `headlandObstacles`, `mastTargetCandidates`, `litShoalIndices`, `litShadowStraitIndices`, `triggeredSecrets`, `enemyPairCooldowns`, `keys`, `lastEmittedHud`).
- В `src/App.tsx` стабильные обработчики сцены, меню и модальных окон обернуты в `useCallback` (с `modeRef` / `profileRef`), а компоненты `GameHud`, `MainMenu`, `HUD`, `TuningDock`, `HeadingChronometerTape` и `BrassCorners` обернуты в `React.memo`.
- Ожидаемый эффект: минимизация реконсиляции React на ~12.5 Гц обновлениях HUD и отсутствие удержания ссылок в памяти при пересоздании сцены.
**Проверка инвариантов:** Разделение React и Three.js сохранено, все кнопки HUD/меню/модалов, управление, хитбоксы и локализация работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 1 | Проход 5/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Аудит на упрощение и анти-раздувание: устранено дублирование логики в `scheduleNextFrame` (обе ветви `if (immediate)` выполняли один и тот же `requestAnimationFrame`) и дублирующийся 20-строчный блок запуска `runEngineWarmupPipeline` между конструктором и `attachToMount` (вынесено в единый метод `startWarmupPipeline` с переиспользуемыми стрелочными коллбэками).
- Заменены замыкания `cancelFrameLoop` / `afterDraw` на прямые дескрипторы (`pendingRafId`, `pendingAfterDrawTimerId`, `pendingAfterDrawSync`) и методы экземпляра (`stopFrameLoop`, `scheduleNextFrame`, `afterDrawPoll`, `afterDrawSchedule`, `scheduleSoftwareAfterDraw`), что полностью убрало 60+ аллокаций замыканий в секунду на каждом тике `requestAnimationFrame` и в software-WebGL цикле.
- Ожидаемый эффект: более предсказуемый, компактный и полностью zero-closure главный цикл кадра без потери точности остановки/возобновления.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, пауза/возобновление/отладочные циклы, управление, хитбоксы и вся визуальная геометрия не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 1 | Проход 6/18 | Инструкция: 3D.txt]
**Измененные файлы:** `src/scene/engravingTextures.ts`, `src/scene/crewCharacterBuilder.ts`, `src/scene/oceanMaterial.ts`, `src/scene/NavalGymScene.ts`, `src/scene/shipBuilder.ts`, `object_catalog.md`
**Суть правок и ожидаемый эффект:**
- Переработаны все 7 объектов `[Приоритет 1]` из `object_catalog.md` (отмечены `[x]`):
  - Добавлены процедурные кэшируемые `normalMap` и `roughnessMap` (`createOakNormalMap`, `createSailNormalMap`, `createClothDetailMaps`, `createKrakenBioMaps`) с прогревом в `warmupShipPbrTextures()`/`warmupWorldPbrTextures()` и поддержкой анизотропии.
  - Флагман и бортовые орудия (`shipBuilder.ts`, `NavalGymScene.ts`): углублен киль, поднят `visualBody.position.y = 0.28 * scale` (и синхронизирован в `setShipLoadoutStyle`), внедрена 3-точечная выборка плавучести `sampleHullBuoyancyY()` для эскорта и врагов без искажения `ship.heave` игрока; добавлены карнизы кормовых галерей, ступенчатые дубовые лафеты (`createSteppedCarriageGeometry`), профилированные Lathe-стволы пушек (`createNavalCannonBarrelGeometry`) с подбросом при откате, улучшенный `sheen` и полупрозрачность парусов.
  - Носовые фигуры и боевые модули: скульптурный Lathe-таран с ребрами, змеиный завиток `TubeGeometry` с челюстями и пульсирующим самоцветом, скошенные крылья и ядро Феникса, фасочный ледокол.
  - Капитан и экипаж (`crewCharacterBuilder.ts`): PBR-текстуры сукна камзола/перевязи, 3-сегментный плюмаж треуголки, вспышка выстрела кремневого пистолета (`muzzleFlash`) и поворот головы/взгляда капитана к борту залпа.
  - Флагманы боссов Актов 1–3 и морские чудовища (`shipBuilder.ts`): адмиральский таран, изогнутые бивни Акта 1, жаровни с живым пламенем Акта 2, двойная кормовая арка с рунным кристаллом Акта 3; полная переработка `buildKrakenBoss` (Lathe-мантия, хитиновый гребень, глаза с вертикальным зрачком, 8 3-суставных щупалец с фазовым запаздыванием, GLSL-шейдер щитового кольца) и `buildKrakenTeaserTentacle` (UV, био-PBR, касательное жало и пульсирующие присоски); мелкоячеистая кружевная пена и Френель-кромка в `oceanMaterial.ts` (`twilight-corsair-ocean-v15`).
- Визуальная проверка в headless Chromium (`playwright-cli`, `.playwright-cli/pass6-action.png`, `1440x900`, `0` ошибок консоли) подтвердила правильную посадку кораблей над ватерлинией, детализацию кормы, парусов, пушек и воды.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, схемы управления (Touch, Mouse, Keyboard, Gamepad), `player.heave`, хитбоксы и сюжет не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 7/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/game/sailingPhysics.ts`, `src/game/abilities.ts`, `src/scene/clothVerlet.ts`, `src/scene/crewCharacterBuilder.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Добавлены zero-allocation методы `computeWhirlpoolPullInto`, `computeBroadsideAlignmentInto`, `computeRecoilPunishSteeringInto` и `computeHarpoonTetherForcesInto` с переиспользуемыми scratch-структурами в `NavalGymScene.ts` (`scratchWhirlpoolPull`, `scratchBroadsideAlign`, `scratchRecoilPunish`, `scratchTetherForces`), что полностью убрало покадровые аллокации в циклах водоворотов, удержания гарпуна, наказания отдачи и проверки дуг бортового залпа.
- В `clothVerlet.ts` внутренние циклы ограничений плаща и вымпела переведены с `Math.hypot` на быстрый `Math.sqrt` с проверкой `distSq` и предвычисленными `invRows`/`invColsM1` вместо `Math.floor`/`%`.
- В `crewCharacterBuilder.ts` передана дистанция `camDist` в `applyPoseToHumanoid`, чтобы пропускать обновление субпиксельных лицевых микро-ригов (брови, веки, зрачки, челюсть, губы) и сгибов пальцев на дистанции свыше 30 м с сохранением полной биомеханики корпуса/конечностей/плаща и детализации вблизи.
- Ожидаемый эффект: снижение нагрузки на CPU и сборщик мусора при большом числе кораблей и экипажей в кадре.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, управление, хитбоксы, анимация экипажа и физика ткани/водоворотов работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 8/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Кэширована высота поверхности океана `enemy.surfaceY` при расчете физики в `stepSimulation()` с прямым чтением в `renderAll()`, что исключило повторный тригонометрический вызов `sampleOceanY(enemy.x, enemy.z)` для каждого врага в кадре.
- В 2D HUD/радар-рендеринге (`drawGlowHalo`, `floatingTexts`) убраны покадровые строковые конкатенации ключей и шрифтов: внедрен двухуровневый кэш `glowSpriteByPair` (ключ `color` -> `stopsKey` с лимитом элементов) и `floatingFontCache` с полной очисткой в `dispose()`.
- Устранены избыточные `ctx.save()`/`ctx.restore()` вокруг `ambientMotes`, `renderBroadsideAimArcs`, `windGust`, `stormEyeZone`, `courseWaypoint` и `drawRadarSecretGlint` (с проверкой `dx*dx + dz*dz <= 4096` без `Math.hypot`), а однотипные маркеры рифов, мин и зон мортир на тактическом радаре объединены в единые проходы `beginPath()` + `fill()`/`stroke()`.
- Ожидаемый эффект: снижение нагрузки на 2D-контекст радара и уменьшение строковых/контекстных аллокаций в кадре.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, радар, прицельные дуги, всплывающий урон, управление и хитбоксы работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 9/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`, `src/scene/shipBuilder.ts`, `src/scene/horizonWorldVfx.ts`
**Суть правок и ожидаемый эффект:**
- В `NavalGymScene.ts` якорь теневой ортографической камеры `sunLight` переведен на квантованную сетку текселей карты теней с `matrixAutoUpdate = false` для `sunLight`, `sunLight.target`, `moonRim` и `sternLight` — убрано дрожание теней (shadow swimming) и избыточные пересчеты матриц освещения в каждом кадре.
- Для `InstancedMesh` (`instProjMesh`, `instBurstMesh`, `instSplinterMesh`, `motesMesh`, `ribbonsMesh`) и `BufferAttribute` (`foamPosAttr`/`foamColAttr`/`foamSizeAttr`/`foamAlphaAttr`, `speedSpray` в `horizonWorldVfx.ts`) внедрены частичные диапазоны выгрузки в GPU (`clearUpdateRanges` + `addUpdateRange`), а `motesMesh`, `ribbonsMesh`, `barrelsInst` и `flotsamInst` переведены на `THREE.DynamicDrawUsage`.
- Ожидаемый эффект: снижение объема `bufferSubData`-выгрузок в GPU при малом числе активных снарядов/частиц и стабильные тени без мерцания на низких/средних пресетах качества.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, освещение, тени, частицы, управление и хитбоксы работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 10/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/engravingTextures.ts`, `src/scene/threeRendererPool.ts`, `src/audio/navalAudio.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `engravingTextures.ts` добавлена функция `disposeProceduralEngravingTextures()` для полного освобождения кэшированных `CanvasTexture`, `DataTexture`, пар карт и закрытия `ImageBitmap` (`bmp.close()`), подключенная в `disposeSharedThreeRenderer()` (`threeRendererPool.ts`) вместе с `disposeCachedProceduralAssets()`.
- В `navalAudio.ts` сохранены ссылки `seaSource` и `stateChangeHandler`: при `dispose()` фоновый источник шума моря корректно останавливается и отключается от графа WebAudio, снимается слушатель `statechange` на `AudioContext`, отключаются узлы усиления/фильтра.
- В `NavalGymScene.ts` усилен жизненный цикл потери/восстановления контекста WebGL (`handleContextLost` очищает зажатые клавиши/тач-руль и останавливает цикл кадра; `handleContextRestored` сбрасывает кэш теней, обновляет буферы инстансных мешей и пены и безопасно перезапускает цикл), а `dispose()` доочищает оставшиеся динамические массивы и коллбек загрузки.
- Ожидаемый эффект: отсутствие утечек WebGL/WebAudio-ресурсов при пересоздании сцены и надежное восстановление картинки после потери контекста GPU.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, аудио-канал, управление и хитбоксы работают без сбоев; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 11/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Аудит на упрощение и анти-раздувание (Wave 2): дублирующиеся вызовы `clearUpdateRanges` / `addUpdateRange` / `needsUpdate` в `stepSimulation`, `stepInstancedParticles`, `stepFoamParticles` и `handleContextRestored` вынесены в компактные единые хелперы `flushInstancedMatrixRange`, `refreshInstancedMeshOnRestore` и `flushFoamBufferAttr` без потери функционала.
- Ожидаемый эффект: чистая, поддерживаемая архитектура выгрузки GPU-буферов без дублирующегося кода при сохранении всех оптимизаций Волны 2 и 3D-детализации Прохода 6.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, визуализация, частицы, управление и хитбоксы не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 2 | Проход 12/18 | Инструкция: 3D.txt]
**Измененные файлы:** `src/scene/shipBuilder.ts`, `src/scene/crewCharacterBuilder.ts`, `src/scene/horizonWorldVfx.ts`, `src/scene/NavalGymScene.ts`, `object_catalog.md`
**Суть правок и ожидаемый эффект:**
- Переработаны все 7 объектов `[Приоритет 2]` из `object_catalog.md` (отмечены `[x]`):
  - Вражеские архетипы (`shipBuilder.ts`): `brig` получил железный таранный шип и бортовые багрово-железные щиты рейдера; `fireship` — скульптурную Lathe-жаровню на треноге с угольным ядром, пульсирующим конусом пламени и клепаными пороховыми бочками; `mortar` — многоступенчатый бронзовый Lathe-ствол тяжелой мортиры на станке с цапфами, зубчатой дугой возвышения, пирамидой ядер и анимацией прицеливания; `healer` — кормовой алтарь-астролябию с противовращающимися карданными кольцами; `wraith` — изогнутые `TubeGeometry` спектральные ребра и колышущиеся болотные огоньки вдоль фальшборта.
  - Конвой и союзник Vexmore (`shipBuilder.ts`, `NavalGymScene.ts`): добавлен флаг `isVexmoreAlly`, бирюзово-золотой двойной азимутальный герб Vexmore, а на конвойные корабли — ящики/тюки груза и изумрудный маяк гильдии.
  - Торговый скиф и экипажи (`shipBuilder.ts`, `crewCharacterBuilder.ts`): скиф получил бушприт, латунные леера, руль, полосатый тент, поворотную грузовую кран-балку с раскачивающимся тюком, бочки, клетку фонаря и двойное кольцо торга; шкипер и матрос получили выразительные жесты приветствия фонарем/обхода; потерпевший крушение пловец — плавающую дубовую доску, спасательный круг с канатом и двойную противофазную рябь воды.
  - Боевые VFX (`NavalGymScene.ts`, `horizonWorldVfx.ts`): инстансные снаряды ориентируются кватернионом по вектору скорости с вытянутым трассером; вспышки `instBurstMat` переведены на `AdditiveBlending`; щепки `sharedSplinterGeo` выполнены как фасочные `ExtrudeGeometry`-доски с торможением о поверхность воды; орудийный дым получил дульную огненную вспышку (`c === 0`); 3D-молнии такелажа получили ветвящиеся отростки и двойное мерцание; `createSpeedSpraySystem` дополнен 4-й зоной V-образного кильватера и частичной выгрузкой `colAttr`.
- Визуальная проверка в headless Chromium (`playwright-cli`, `.playwright-cli/pass12-desktop.png` и `.playwright-cli/pass12-combat.png`, `1440x900`, `0` ошибок консоли) подтвердила читаемость новых щитов и тарана вражеского брига, пловца со спасательным кругом и доской, трассирующих снарядов и дульных вспышек залпа.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, схемы управления (Touch, Mouse, Keyboard, Gamepad), хитбоксы и сюжет не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 13/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`, `src/scene/horizonWorldVfx.ts`
**Суть правок и ожидаемый эффект:**
- В `NavalGymScene.ts` (`stepInstancedParticles`) внедрен битовый трекер видимости слотов `flotsamSlotVisible` и диапазонный upload матриц `flushInstancedMatrixRange` для `instFlotsamMesh`: неактивные уже скрытые слоты больше не пересчитываются и не выгружаются в GPU.
- В `stepFoamParticles` вынесен расчет `waterDrag` из цикла, добавлен трекинг грязного диапазона (`foamDirtyMin`/`foamDirtyMax`) и частичная выгрузка `flushFoamBufferAttr(attr, endIdx, itemSize, minIdx)` только для измененных частиц.
- В `stepSimulation` переиспользованы предвычисленные `dirX`/`dirZ` курса игрока при расчете `camera.lookAt` (убраны лишние `Math.sin`/`Math.cos`); в 2D-рендере кильватера и нефтяных пятен `Math.hypot` заменен на `Math.sqrt` с проверкой `lenSq`, `ctx.save()`/`restore()` вызываются только при наличии сегментов следа, а дальние/невидимые `oilSlicks` отсекаются по `distSq > 22500` до выборки `sampleOceanY`.
- В `horizonWorldVfx.ts` добавлено кэширование статических координат блокады (`lastBlockadeCount`, `hadBlockadeFlash`) для частичной выгрузки `BufferAttribute` и кэш трансформации `stormWall` (`lastWallOffset`/`DirX`/`DirZ`) + гистерезис `rainMat.opacity`, исключивший покадровый `updateMatrix()` стены шторма.
- Ожидаемый эффект: снижение CPU-времени на физику частиц/VFX и сокращение объема PCIe-выгрузок буферов в GPU.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, схемы управления (Touch, Mouse, Keyboard, Gamepad), хитбоксы и геймплей не затронуты; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 14/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/oceanMaterial.ts`, `src/scene/shipBuilder.ts`
**Суть правок и ожидаемый эффект:**
- В `oceanMaterial.ts` (ключ кэша программ обновлен до `twilight-corsair-ocean-v16`) в вершинном и фрагментном шейдерах устранены трансцендентные вызовы `pow(..., 2.0/1.5/3.0/4.2)` в пользу прямых умножений и `sqrt`, отсечен дорогой блик `pow(sunNdh, 240.0)` при `sunNdh <= 0.88`, а цикл прибрежной пены вокруг мысов отсекает пиксели вне радиуса `24 м` (`dSq < 576.0`) до вызова `sqrt` и `sin`.
- В `oceanMaterial.ts` (`update()`) добавлено кэширование `uWindDir`, `rogueWasActive` и `lastRogueDirX`/`Z`, чтобы не вызывать `.normalize()` и перезапись вектора каждый кадр при неизменном направлении волны.
- В `shipBuilder.ts` в шейдере купола неба (`skyMat`) добавлено ветвление по высоте `h` и углу солнца `sunAmt`: расчет мерцания звезд пропущен ниже `h <= 0.18`, двойной 4-октавный `fbm` облаков пропущен при `h <= 0.015 || h >= 0.74`, а `pow(sunAmt, 42.0)` и `pow(sunAmt, 3.0)` отсечены по порогу или заменены умножениями; в шейдере водоворота `pow(..., 2.1)` заменен на квадрат `invR * invR`.
- Ожидаемый эффект: заметное ускорение фрагментных/вершинных шейдеров воды и неба без изменения картинки.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, внешний вид океана, неба и водоворотов, управление и хитбоксы идентичны; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 15/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/App.tsx`, `src/components/GameHud.tsx`, `src/components/StatusModal.tsx`, `src/components/HarborModal.tsx`, `src/scene/assetLoader.ts`
**Суть правок и ожидаемый эффект:**
- В `src/App.tsx` устранено троекратное повторное чтение и разбор `loadCaptainProfile()` / `loadGameSettings()` из `localStorage` при первом монтировании (переиспользованы `profileRef.current` и `settingsRef.current`), добавлена немедленная синхронизация `document.body.dataset.state = nextMode` прямо в коллбэке `onModeChange` и удалена лишняя зависимость `hud.bossKey` из эффекта баннеров.
- Обработчики меню/модалов/кампании в `src/App.tsx` обернуты в `useCallback` через ref-ссылки (`selectedActRef`, `selectedModeRef`, `profileRef`, `activeContractsRef`), а `StatusModal` и `HarborModal` обернуты в `React.memo`, благодаря чему 12.5 Гц обновления `hud` не разрушают мемоизацию `MainMenu` и модалов.
- В `GameHud.tsx` результат `computeContractModifiers(hud.activeContracts)` мемоизирован через `React.useMemo`; в `assetLoader.ts` устранен двойной взвод `tex.needsUpdate = true` при промоуте `OffscreenCanvas` в `ImageBitmap`.
- Ожидаемый эффект: ускорение холодного старта React/Three.js, точное отражение `body.dataset.state` и снижение лишней реконсиляции UI на тиках HUD.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, интерфейс, модалы, кнопки, управление и локализация работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 16/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`, `src/scene/horizonWorldVfx.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/horizonWorldVfx.ts` (`createSpeedSpraySystem`) добавлен метод `reset()`, который обнуляет активные частицы кильватерного шлейфа, паркует координаты буфера за экран (`y = -999`) и обновляет только затронутый диапазон `posAttr`/`alphaAttr`.
- В `src/scene/NavalGymScene.ts` (`clearVfx()`) устранено сохранение «хвостовых» частиц и плавающих обломков между рестартами рейса, возобновлениями боя и выходом в меню: при `clearVfx()` теперь полностью сбрасываются `foamPool` (с обнулением `foamPosAttr`/`foamAlphaAttr` через частичный `flushFoamBufferAttr`), `speedSpray?.reset()`, активные слоты `flotsamPool`/`instFlotsamMesh` (`flotsamSlotVisible`), `lightningAlpha` и карта `enemyPairCooldowns`.
- Проверена целостность кеширования процедурных текстур (`createFoamSpriteTexture` через `markSharedAsset` и `disposeProceduralEngravingTextures`) и общих геометрий в `shipBuilder.ts` и `threeDispose.ts` — утечек GPU-ресурсов и двойного `.dispose()` не выявлено.
- Ожидаемый эффект: абсолютно чистый сброс всех пулов частиц, обломков и кулдаунов при смене сцен/рестартах без утечек видеопамяти.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, механики рестарта/возврата в гавань/паузы и жизненный цикл WebGL-пула работают без артефактов; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 17/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/App.tsx`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Проведен аудит упрощения и устранения дублирующегося бойлерплейта в `src/App.tsx`: выделены общие хелперы `resetRunPresentationState`, `syncSceneShipLoadout` и `commitProfileChange`, которые убрали ~110 строк однотипных оберток `setProfile` + `saveCaptainProfile` и повторяющихся сбросов состояния похода/запуска кампании.
- Все 17 обработчиков гавани/журнала/анонсов (`handleBuyUpgrade`, `handleSelectShipClass`, `handleHireOrToggleOfficer`, `handleUnlockPerk`, `handleSelectCrest`, `handleSelectFigurehead`, `handleSelectHullModule`, `handleChooseVexmoreFate`, `handleToggleBeacon`, `handleBuyRumorMap`, `handleClaimPilotTale`, `handleToggleCrownTide`, `handleHireOrToggleTavernOfficer`, `handleUnlockOrEquipBanner`, `handleUnlockOrEquipCosmetic`, `handleClaimDailyLog`, `handleMarkAnnouncementSeen`) и коллбэки `StatusModal` (`handleLaunchEndlessFromStatus`, `handleOpenHarborFromStatus`, `handleOpenChaptersFromStatus`, `handleStatusResumeOrReplay`) переведены на стабильный `useCallback`, устраняя тихий сброс мемоизации `React.memo(HarborModal)` и `React.memo(StatusModal)` на тиках HUD.
- В `NavalGymScene.ts` (`resetVoyage`) удален лишний повторный цикл обнуления `flotsamPool.items` перед `clearVfx()`, так как `clearVfx()` теперь централизованно сбрасывает и пул, и GPU-матрицы `instFlotsamMesh`.
- Ожидаемый эффект: более компактный, читаемый код без потери функционала и фактическое срабатывание мемоизации модалов при работе HUD.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, весь UI, гавань, журнал, награды и управление работают идентично; 143/143 юнит-теста, `tsc --noEmit` и сборка прошли чисто.

### [Волна 3 | Проход 18/18 | Инструкция: 3D.txt]
**Измененные файлы:** `src/scene/shipBuilder.ts`, `src/scene/horizonWorldVfx.ts`, `src/scene/NavalGymScene.ts`, `object_catalog.md`
**Суть правок и ожидаемый эффект:**
- Завершены все оставшиеся 11 позиций `[Приоритет 3]` и `[Приоритет 4]` в `object_catalog.md` (итог: **25/25**):
  - **Морской форт (`buildSeaFortress`):** добавлены каменные волнорезы основания (`fortress_piers_merged`), восьмигранный карниз, 8 темных казематных амбразур, маск-щит башни, скульптурные `LatheGeometry` стволы орудий и латунная клетка жаровни.
  - **Скалистые мысы, окружение и водовороты (`buildEngravedHeadland`, `buildTwilightParallaxEnvironment`, `buildWhirlpoolVortex`):** приливная пена и 6 объединенных контрфорсов мысов + живое пламя жаровен; лунный ореол купола, контурный свет гребней горных цепей и вертикально сглаженный GLSL-шейдер туманного кольца; встречное внутреннее кольцо пены и кэширование геометрии водоворота.
  - **Интерактивные буи, реликты и мины (`buildWaypointBeacon`, `buildRelicBuoy`, 6 секретных квестовых пропов, `buildFloatingMineBuoy`, `sharedMineKegGeo`/`sharedMineBandGeo`):** Lathe-пьедестал и карданы, раскачивающийся колокол с языком, шпангоуты остова, трезубые громоотводы, оковка рифового сундука, кранец пролива Теней, орбитальные базальтовые осколки разлома, нижний балласт шипастой мины и бондарные Lathe-бочки пороховых мин со сдвоенными обручами, GLSL-лучи маяков и компасный воротник с клеткой.
  - **Природа, пропы, горизонт и атмосфера (`buildFloatingProp`, `buildWreckageCluster`, `sharedFlotsamGeo`, `buildFallingBoulderMesh`, `buildStormEyeZone`, `buildAtmosphericVfx`, `buildSeagullFlock`, `createDistantHorizonSystem`, `createStormFrontVisualSystem`):** Lathe-бутылка рома с сургучом и стойки ящиков, скобы сундука и бочка на плоту, фасочные доски `ExtrudeGeometry`, граненые валуны и глыбы, GLSL-воронка и 8 компасных меток Глаза Шторма, мягкие GLSL-лучи заката без полос, 2-суставные крылья чаек с Lathe-телом, ступенчатые Lathe-маяки горизонта, бондарные бочки, кормовая надстройка дальних остовов и многослойные валы с зарницами штормового фронта.
- Ожидаемый эффект: цельная, многослойная 3D-сцена без единого примитива-заглушки, без полос god rays и с сохранением кэша общих геометрий и нулевых аллокаций в игровом цикле.
**Проверка инвариантов:** Хитбоксы, радиусы триггеров, физика волн/плавучести, управление, квесты, диалоги, локализация и разделение React/Three.js полностью сохранены; 143/143 юнит-теста, `compile_applet`, `tsc --noEmit` и визуальная проверка в headless Chromium (чистый закатный старт и боевой залп с фортом/миной/чайками, 0 ошибок в консоли) прошли успешно.

---

## Цикл 2 (Продолжение Start.txt)

> *До старта Волны 1 по прямому запросу пользователя выполнен выбор случайного стартового музыкального трека (`src/game/musicCatalog.ts`: `pickInitialTrackIndex`, `src/audio/navalAudio.ts`: `initMusicCarousel`, тест `src/game/musicCatalog.test.ts`); далее на всех проходах 1–18 аудио-движок и звуки не затрагиваются.*

### [Цикл 2 | Волна 1 | Проход 1/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Внедрен хелпер `swapPopAt<T>(arr, index)` (O(1) удаление перестановкой с хвостом), заменивший дорогостоящие вызовы `.splice(i, 1)` (O(N) сдвиги памяти) в 11 горячих циклах симуляции и VFX (`activeMines`, `floatingMines`, `fallingBoulders`, `mortarZones`, `floatingProps`, `oilSlicks`, `lightningArcs`, `projectiles`, `floatingTexts`, `flashRings`, `smokePuffs`, `lightningBolts3D`).
- Последовательный шлейф кильватера `wakeNodes` (где порядок узлов определяет касательные ленты) переведен на однопроходную уплотняющую запись без сдвигов `splice`, а переполнение `spawnOilSlick` вместо `this.oilSlicks.shift()` находит нефтяное пятно с минимальным остатком жизни и перезаписывает его слот на месте.
- Ожидаемый эффект: полное устранение O(N)-сдвигов массивов и лишних копирований памяти во время массовых залпов, обстрелов и взрывов.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, порядок ленты кильватера, хитбоксы, управление и сценарий не нарушены; 144/144 юнит-теста, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 1 | Проход 2/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Полностью пулирован жизненный цикл 3D-молний такелажа (`PooledLightningBolt3D`, `lightningBoltPool`, `acquireLightningBolt3D`, `releaseLightningBolt3D`): вместо создания на каждый удар 1 новой `Group`, 2 `MeshBasicMaterial` и 18 `Mesh` с последующим `disposeObject3D()`, 9-сегментный каркас с ветвями переиспользуется целиком через `group.visible = true/false` с полным освобождением в `dispose()`.
- Объединено пулирование 3D-дыма (`spawnPooledSmokePuff`, `releaseSmokePuff`): пул хранит готовые записи `SmokePuff3D` вместе со ссылкой на `mat` и переключает `mesh.visible` вместо частых `scene.add()`/`scene.remove()`, аллокаций объектов `{ mesh, vx... }` и приведений типа материала в кадре.
- Ожидаемый эффект: полное исключение динамических аллокаций/диспоуза WebGL-материалов и сдвигов списка дочерних узлов сцены при грозах и дымовых завесах.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, визуализация молний/дыма, управление, хитбоксы и очистка памяти при размонтировании не нарушены; 144/144 юнит-теста, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 1 | Проход 3/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Заменены аллокации замыканий/массивов `.filter()`, `.find()`, `.some()`, `.every()` на прямые циклы без замыканий и выделенные хелперы (`findAliveEnemyById`, `findFirstAliveBoss`, `hasAliveEnemy`, `countAliveEnemies`, `isClearOfHeadlands`) в горячих точках симуляции (`updateMusicCondition`, `checkFleetEliminated`, `stepHarpoon`, `syncWaveBountyGoals`, `resolveActiveWreckageChoice`, `checkSecretQuests`, `stepKrakenTeaser`).
- Переведены проверки расстояний `Math.hypot(...) < R` на квадратичные проверки `dx * dx + dz * dz < R * R` без лишних квадратных корней в горячих циклах коллизий снарядов, активных и плавучих мин, обломков, торговца, путевого маяка, нефтяных пятен и отбрасывания по высоте `p.y` до цикла по целям.
- Ожидаемый эффект: снижение CPU-времени на физику залпов и устранение мелких GC-аллокаций замыканий в кадре.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, точные радиусы попаданий/взаимодействий, управление, квесты и сценарий идентичны; 144/144 юнит-теста, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 1 | Проход 4/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/components/CursorSparkOverlay.tsx`, `src/components/DesktopControls.tsx`, `src/components/MobileControls.tsx`, `src/components/AstrolabeCrest.tsx`, `src/components/CeremonialBanner.tsx`, `src/components/RollingNumber.tsx`, `src/components/LoadingProgressOverlay.tsx`, `src/components/ModalPager.tsx`, `src/components/VictoryAnnouncementQueue.tsx`
**Суть правок и ожидаемый эффект:**
- В `CursorSparkOverlay.tsx`: заменены `sparks.shift()`/`.splice()` на `swapPopAt()`, убрана двойная выборка `Math.sqrt(distSq)` и аллокация объекта в `sampleQuadraticBezier`, вызовы `ctx.save()`/`restore()` вокруг монет заменены на `ctx.setTransform(...)`, добавлена очистка таймера `walletPulseTimer` при размонтировании, компонент обернут в `React.memo`.
- В `MobileControls.tsx` и `DesktopControls.tsx`: предвычислены константные радиальные смещения `RADIAL_AMMO_OFFSETS` (без 7-кратного пересчета тригонометрии на тике HUD) и вынесен `DESKTOP_AMMO_TYPES` за пределы рендера; оба компонента обернуты в `React.memo`.
- Компоненты `AstrolabeCrest`, `CeremonialBanner`, `RollingNumber`, `LoadingProgressOverlay`, `ModalPager` и `VictoryAnnouncementQueue` обернуты в `React.memo` для исключения лишней реконсиляции UI на тиках HUD.
- Ожидаемый эффект: плавный UI-оверлей без микрофризов 2D-канваса и минимальная нагрузка на React VDOM при обновлении счетчиков/кулдаунов.
**Проверка инвариантов:** Разделение React и Three.js сохранено, все кнопки/джойстик/колесо боеприпасов, анимации UI и локализация работают идентично; 144/144 юнит-теста, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 1 | Проход 5/18 | Инструкция: Super.txt (п. 5 — Аудит)]
**Измененные файлы:** `src/game/uiEffects.ts`, `src/game/uiEffects.test.ts`, `src/components/CursorSparkOverlay.tsx`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- Консолидирован дублированный хелпер `swapPopAt<T>` в `src/game/uiEffects.ts` с общим переиспользованием в `CursorSparkOverlay.tsx` и `NavalGymScene.ts`, а также добавлен общий хелпер `findByNumericIndex`, заменивший дублирующиеся циклы поиска по индексу в `checkSecretQuests` (`shoalSpots` и `shadowStraitBuoys`).
- В `summarizeMobileAbilities` (`src/game/uiEffects.ts`) устранено создание временного массива `states` и цепочки `.filter(Boolean)` на каждом тике мобильного HUD в пользу прямого целочисленного подсчета `readyCount`.
- В `NavalGymScene.ts` `suspendToMenu()` удалена промежуточная аллокация массива `.filter((e) => e.alive).map(...)` с заменой на прямой проход циклом, а также добавлен модульный тест на `swapPopAt` и `findByNumericIndex`.
- Ожидаемый эффект: упрощение кодовой базы без дубликатов, сохранение всех 3D-ассетов и шейдеров и сокращение мелких временных аллокаций в UI/симуляции.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, все ранее внедренные 3D-модели/шейдеры/Verlet-ткань и механики не затронуты; 145/145 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 1 | Проход 6/18 | Инструкция: 3D.txt (Итерация 1)]
**Измененные файлы:** `src/scene/combatVfx3d.ts`, `src/scene/combatVfx3d.test.ts`, `src/scene/NavalGymScene.ts`, `object_catalog.md`
**Суть правок и ожидаемый эффект:**
- Перестроена 3D-геометрия дымовых клубов (`createSculptedSmokeCloudGeometry` — объединенные 5 смещенных мягких икосаэдрических долей с волновой модуляцией вершин и вращением в полете `rotX`/`rotY`) взамен простого `DodecahedronGeometry`, а в `clearVfx()` добавлен корректный возврат активного дыма в пул.
- Усилена скульптурность пулированной 3D-молнии: стволы/свечение заменены на сужающиеся конусы, а в точку удара добавлена фасочная 10-лучевая корона пробоя (`createLightningCoronaGeometry`, `coronaMesh`) с динамическим импульсом и вращением.
- Внедрен 3D-абордажный и боевой гарпун (`createHarpoonTetherRig`, `updateHarpoonTetherRig`): кованый `LatheGeometry`-стержень с 4-мя фасочными лапами-крюками (`ExtrudeGeometry`), светящимся рунным кольцом (бирюзовый для гарпуна / золотой для абордажа) и 10-сегментным провисающим цепным канатом без аллокаций в кадре.
- Добавлены пулированные 3D-телеграфы мортирного обстрела на водной глади (`createMortarBeaconShaderMaterial`, `mortarBeaconPool`): кастомный GLSL-шейдер концентрических рунических колец, 12 компасных засечек и сходящегося кольца таймера прямо по высоте волны `sampleOceanY`.
- Внешний вид подтвержден в headless Chromium (`playwright-cli`, `c2-pass6.png` и `c2-pass6-combat.png`, 0 ошибок консоли): объемная завеса фантомного дыма, светлый силуэт флагмана и боевые VFX читаются органично и чисто.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, физика гарпуна, хитбоксы мортирных зон, управление и аудио-движок не затронуты; полная очистка добавлена в `dispose()`; 147/147 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 7/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/shipBuilder.ts`
**Суть правок и ожидаемый эффект:**
- В `buildEngravedHeadland` и `getSharedHeadlandBiomeMats` устранена мутация общего материала из `getSharedBasicMat` в пользу выделенного кэшированного `surfCollarMat`, а также добавлен `finGeo.dispose()` внутри генерации контрфорсов `hl_buttress_merged`.
- В `buildRelicBuoy`, `buildWreckageCluster` и `buildMerchantSkiff` повторно использованы общие материалы (`getSharedFloatingPropAssets().shadowMat`, `getSharedShipStaticMats().enemyBrassMat`, кэшированный `cachedRelicBaseRingMat`) вместо создания дубликатов при каждом спавне.
- В `buildCorsairShip` (`winMuntinsMesh`), `buildFloatingProp`, `buildRelicBuoy`, `buildWreckageCluster` и `buildMerchantSkiff` статические меши и поддеревья зафиксированы через `freezeStaticObject` / `freezeStaticHierarchy` (`matrixAutoUpdate = false`).
- Ожидаемый эффект: сокращение числа уникальных WebGL-материалов и исключение десятков лишних пересчетов мировых матриц `Matrix4` в каждом кадре.
**Проверка инвариантов:** Разделение React и Three.js сохранено, все динамические узлы (паруса, подвесной тюк торговца, экипаж, кольца и вращающиеся кристаллы) остались подвижными; 147/147 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 8/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `NavalGymScene.ts` вынесены статические шаблоны пунктира (`DASH_EMPTY`, `DASH_GUST`, `DASH_MORTAR`, `DASH_AIM`, `DASH_WAYPOINT`), полностью устранив покадровые аллокации массивов при вызовах `ctx.setLineDash(...)` в `renderVfx`, `renderBroadsideAimArcs` и `renderTacticalRadar`.
- В `renderVfx` циклы абордажных рамок (`boardable`) и закадровых маркеров угроз переведены с парных накопляющих матричных операций `translate/rotate/-rotate/-translate` на точный сброс через `ctx.setTransform(1, 0, 0, 1, x, y)` + `ctx.rotate(...)`, что убирает дрейф матрицы и сокращает число матричных перемножений на 2D-оверлее.
- В горячих проверках дистанций симуляции, VFX и `emitHud` (обстрел, мортиры, бродячий вал, границы арены, Око бури, прыжки Бездны, аура лечения, магнит добычи, поиск клада, нефтяные пятна, 8/9-й секретные квесты, DLC-секреты и фокус-цель HUD) вызовы `Math.hypot` заменены на квадратичные сравнения без корня и `Math.sqrt` только там, где требуется точная длина.
- Ожидаемый эффект: снижение нагрузки на сборщик мусора от 2D-HUD оверлея и ускорение покадровых проверок дистанции в плотных боях.
**Проверка инвариантов:** Разделение React (`src/App.tsx`) и Three.js (`NavalGymScene.ts`) сохранено, все радиусы срабатывания, отображение 2D-маркеров, боеприпасы и управление идентичны; 147/147 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 9/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/components/ChapterSelectModal.tsx`, `src/components/ChronicleModal.tsx`, `src/components/ControlsModal.tsx`, `src/components/EncounterModal.tsx`, `src/components/SecretsModal.tsx`, `src/components/BrassCorners.tsx`, `src/game/sailingPhysics.ts`, `src/game/voyageSystems.ts`
**Суть правок и ожидаемый эффект:**
- Все оставшиеся модальные окна (`ChapterSelectModal`, `ChronicleModal`, `ControlsModal`, `EncounterModal`, `SecretsModal`) обернуты в `React.memo`, а статические таблицы (`LOG_KEYS_BY_ID` в `ChronicleModal`, `CORNER_POSITIONS` в `BrassCorners`) вынесены на уровень модуля во избежание пересоздания на рендерах.
- В чистой физике (`src/game/sailingPhysics.ts` и `src/game/voyageSystems.ts`): вынесен константный массив `SAIL_LEVELS` из `stepSailLevel`, а частые вызовы `Math.hypot` в `canBoardEnemy`, `isInsideWindGust`, `computeRakingShotMultiplier`, `computeCompassBearingDeg`, `resolveShipPairCollisionInto` и `computeBroadsideAlignmentInto` переведены на квадратичные сравнения и `Math.sqrt`.
- Ожидаемый эффект: изоляция VDOM модальных окон от частых тиков HUD и снижение мелких аллокаций в физических функциях.
**Проверка инвариантов:** Все модальные диалоги, вкладки, пагинация, локализация, физика абордажа и парусного хода полностью сохранены; 147/147 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 10/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`, `src/scene/threeDispose.ts`, `src/scene/threeDispose.test.ts`, `src/scene/horizonWorldVfx.ts`, `src/scene/shipBuilder.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/threeDispose.ts` (`disposeMaterialAndTextures`): расширена очистка `ShaderMaterial` на текстуры внутри `uniforms` (одиночные значения и массивы) с защитой `isSharedAsset(...)`, а в `src/scene/threeDispose.test.ts` добавлен модульный тест, подтверждающий однократное освобождение локальных uniform-текстур при сохранности общих.
- В `src/scene/NavalGymScene.ts` (`dispose()`): добавлены освобождение shadow map render target (`sunLight.shadow.map?.dispose()`), вызовы `.dispose()` для всех источников света (`hemiLight`, `sunLight`, `moonRimLight`, `flashLight`), обнуление размеров кэшированных 2D-канвасов (`vfxCanvas`, `radarStaticCanvas`, `glowSpriteByPair`) для мгновенного возврата памяти и `scene.clear()`.
- В `src/scene/horizonWorldVfx.ts` (`createDistantHorizonSystem().dispose()`) и `src/scene/shipBuilder.ts` (`buildAtmosphericVfx().dispose()`) добавлен вызов `.dispose()` для всех `InstancedMesh` (`barrelsInst`, `flotsamInst`, `hulksInst`, `motesMesh`, `stacksMesh`, `ribbonsMesh`).
- Ожидаемый эффект: полное освобождение GPU-буферов, теневых карт, uniform-текстур и 2D backing stores при пересоздании/размонтировании сцены без затрагивания общих кэшированных ассетов.
**Проверка инвариантов:** Разделение React и Three.js сохранено, рендеринг, теневая карта и пул рендерера не нарушены; 148/148 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 11/18 | Инструкция: Super.txt (п. 5 — Аудит)]
**Измененные файлы:** `src/game/sailingPhysics.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `src/game/sailingPhysics.ts`: консолидирована дублированная логика определения курса относительно ветра и его эффективности между `computeWindEfficiencyScalar` и `computeWindEfficiency` через единые чистые функции `getPointOfSail` и `efficiencyFromPointOfSail` без дублирования пороговых углов.
- В `src/scene/NavalGymScene.ts`: консолидированы повторяющиеся блоки освобождения 3D-молний (`disposeLightningBolt3D`) и обнуления backing store кэшированных 2D-канвасов (`releaseCanvasBackingStore`) в `dispose()` и `releaseLightningBolt3D()`.
- Ожидаемый эффект: чище архитектура физики паруса и управления GPU/2D-ресурсами при полной сохранности всех 3D-мешей, материалов и механик.
**Проверка инвариантов:** Разделение React и Three.js сохранено, расчёт скорости/курса и все VFX-пулы работают идентично; 148/148 юнит-тестов, `tsc --noEmit` и `compile_applet` прошли чисто.

### [Цикл 2 | Волна 2 | Проход 12/18 | Инструкция: 3D.txt (Итерация 2)]
**Измененные файлы:** `object_catalog.md`, `src/scene/combatVfx3d.ts`, `src/scene/combatVfx3d.test.ts`, `src/scene/NavalGymScene.ts`, `src/scene/crewCharacterBuilder.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/combatVfx3d.ts` и `src/scene/NavalGymScene.ts`: сферическая заготовка `instProjMesh` заменена на скульптурный оживальный Lathe-снаряд (`createSculptedOrdnanceShellGeometry`) с ведущим пояском и хвостовым сужением, ориентированный острием вдоль вектора скорости `+Z`, а материал переведён на `MeshStandardMaterial` с металлическими бликами и тёплой подсветкой трассера. В `src/scene/combatVfx3d.test.ts` добавлен тест геометрии и направленности снаряда.
- В `src/scene/crewCharacterBuilder.ts`: простые примитивы обуви, рукояти кремнёвого пистолета и спасательной доски заменены на скульптурные `ExtrudeGeometry` (фасочный носок, щепастая дубовая доска с PBR `createEngravedOakTexture`/`createOakNormalMap`) и `LatheGeometry` (голенище с икроножным профилем, раструб ботфорта и ореховая рукоять с навершием).
- Ожидаемый эффект: залповые снаряды читаются как литые морские боеприпасы в полёте, а силуэты матросов, капитана и пловца-потерпевшего приобрели детализированную фактуру и пропорции на палубе и воде.
**Проверка инвариантов:** Хитбоксы снарядов, логика боя, кинематика экипажа, Verlet-плащ, управление и разделение React/Three.js не затронуты; `compile_applet`, `tsc --noEmit`, 148/148 тестов и визуальная проверка в headless Chromium (`c2-pass12.png`, `c2-pass12-crew.png`, 0 ошибок в консоли) прошли успешно.

### [Цикл 2 | Волна 3 | Проход 13/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/oceanMaterial.ts`, `src/scene/horizonWorldVfx.ts`, `src/scene/shipBuilder.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/oceanMaterial.ts`: добавлены грязевые кэш-проверки (dirty checks) для `uLowQuality`, `uWaveHeight`, `uSwellScale`, `uStormIntensity`, `uBiolumIntensity`, `uLightningFlash`, состояния `wakeWasActive` при нулевом кильватере и перенос обновления `uShipWakeDir` внутрь ветки изменения курса `shipWake.heading !== lastShipHeading`.
- В `src/scene/horizonWorldVfx.ts`: кэширован `pixelRatio` в `createSpeedSpraySystem` и `createDistantHorizonSystem` (`lastSprayPixelRatio`, `lastHorizonPixelRatio`) и добавлен порог чувствительности обновления `wallMat.uniforms.uOpacity` в `createStormFrontVisualSystem`.
- В `src/scene/shipBuilder.ts`: добавлен кэш темы/позиции камеры в `buildTwilightParallaxEnvironment` (`lastThemeRef`, `lastCamX`, `lastCamZ`), а также защита от избыточных перекрашиваний/перезаписи uniform `lastInside` в `buildStormEyeZone`.
- Ожидаемый эффект: исключение лишних покадровых мутаций Three.js uniform-объектов и векторов/цветов при стабильных параметрах среды и камеры.
**Проверка инвариантов:** Все шейдеры океана, неба, параллакса, штормового фронта и бурь работают идентично; `compile_applet`, `tsc --noEmit` и 148/148 юнит-тестов прошли чисто.

### [Цикл 2 | Волна 3 | Проход 14/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/App.tsx`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `src/App.tsx`: добавлен `hudRef` синхронно с состоянием `hud`, а коллбэки `handleNextAct`, `handleOpenHarborFromStatus` и `handleStatusResumeOrReplay` переведены на чтение `hudRef.current`, устранив зависимость `useCallback` от полей `hud.*`.
- В `src/scene/NavalGymScene.ts` (`emitHud`): непрерывные float-поля углов (`headingRad`, `windAngleRad`), `crestScore`, `hullHp`, `bossHp` и таймеров перезарядки квантованы по визуальному шагу дисплея (`quantStep`), чтобы субпиксельный/миллисекундный дрейф не срывал дедупликацию `areHudSnapshotsEqual`.
- Ожидаемый эффект: стабильные ссылки коллбэков в `StatusModal`/`GameHud` и меньше лишних React ре-рендеров без изменения визуальной плавности.
**Проверка инвариантов:** Разделение React (`App.tsx`) и Three.js (`NavalGymScene.ts`), управление и все показания HUD (компас, перезарядка, полосы HP, комбо) сохранены без искажений; `compile_applet`, `tsc --noEmit` и 148/148 юнит-тестов прошли чисто.

### [Цикл 2 | Волна 3 | Проход 15/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/NavalGymScene.ts`: добавлен трекинг диапазона `projColorMin..projColorMax` для `instProjMesh.instanceColor` с выгрузкой только изменённого сегмента (`clearUpdateRanges` + `addUpdateRange(projColorMin * 3, span * 3)`) вместо полной перезаливки буфера цветов при спавне каждого снаряда.
- В `clearVfx()` очистка `instBurstMesh` и `instSplinterMesh` переведена на точечный сброс и частичную выгрузку только реально активных слотов через `flushInstancedMatrixRange` с обнулением состояния `projColorMin/projColorMax/projColorDirty`.
- Ожидаемый эффект: сокращение объёма CPU→GPU загрузок инстансных буферов при плотном артиллерийском огне и смене волн/рестарте.
**Проверка инвариантов:** Палитры трассеров/щепок/вспышек и сброс VFX-пулов работают идентично; `compile_applet`, `tsc --noEmit` и 148/148 юнит-тестов прошли чисто.

### [Цикл 2 | Волна 3 | Проход 16/18 | Инструкция: Super.txt]
**Измененные файлы:** `src/scene/threeRendererPool.ts`, `src/scene/threeRendererPool.test.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/threeRendererPool.ts`: выделены `buildEnvironmentTexture`, `createComposerPipeline`, `markSceneTexturesDirty` и добавлена функция `restorePooledRendererAfterContextLost`, которая при восстановлении WebGL-контекста пересобирает PMREM `envTexture` (с освобождением старой), пересоздаёт `EffectComposer` + `UnrealBloomPass` + `SMAAPass` + `OutputPass`, сбрасывает `shadersCompiled`/`ktx2SupportedCache` и помечает все текстуры сцены и uniform-переменные `ShaderMaterial` флагом `needsUpdate = true`.
- В `src/scene/NavalGymScene.ts` (`handleContextRestored`): подключён полный цикл восстановления через `restorePooledRendererAfterContextLost` с повторной синхронизацией `setGraphicsQuality` и ресайзом.
- В `src/scene/threeRendererPool.test.ts`: добавлен юнит-тест на сброс флагов и повторную маркировку текстур/униформ сцены при восстановлении контекста.
- Ожидаемый эффект: устойчивый выход из потери WebGL-контекста без чёрных материалов, битого пост-процессинга и висящих render targets.
**Проверка инвариантов:** Пул рендереров и рендер-пайплайн при старте и перемонтировании не затронуты; `compile_applet`, `tsc --noEmit` и 149/149 юнит-тестов прошли чисто.

### [Цикл 2 | Волна 3 | Проход 17/18 | Инструкция: Super.txt (п. 5 — Аудит)]
**Измененные файлы:** `src/scene/threeDispose.ts`, `src/scene/threeRendererPool.ts`, `src/scene/NavalGymScene.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/threeDispose.ts` и `src/scene/threeRendererPool.ts`: выделен единый итератор текстур материала и uniform-словарей `forEachMaterialTexture`, устранивший дублирующийся обход свойств/униформ между освобождением памяти (`disposeMaterialAndTextures`) и восстановлением контекста (`markSceneTexturesDirty`).
- В `src/scene/NavalGymScene.ts`: повторяющиеся привязки пула рендерера (`renderer`, `envTexture`, `scene.environment`, `composer`, `bloomPass`, `smaaPass`) в конструкторе, `attachToMount` и `handleContextRestored` объединены в единый метод `syncRendererPoolReferences`.
- Ожидаемый эффект: упрощение поддержки WebGL lifecycle и исключение расхождений между стартовой инициализацией, перемонтированием и восстановлением контекста при сохранении всех 3D-ассетов.
**Проверка инвариантов:** Все 3D-меши, шейдеры, эффекты постобработки и жизненный цикл сцены работают идентично; `compile_applet`, `tsc --noEmit` и 149/149 юнит-тестов прошли чисто.

### [Цикл 2 | Волна 3 | Проход 18/18 | Инструкция: 3D.txt (Итерация 3)]
**Измененные файлы:** `object_catalog.md`, `src/scene/shipBuilder.ts`, `src/scene/NavalGymScene.ts`, `src/scene/shipBuilder.test.ts`
**Суть правок и ожидаемый эффект:**
- В `src/scene/shipBuilder.ts`: созданы процедурный набор геометрий `createDolphinGeometries` (гидродинамический `LatheGeometry`-корпус и светлое брюхо с разворотом рострума к `-Z`, серповидный спинной и парные грудные плавники на `ExtrudeGeometry` с фаской, вильчатый хвостовой плавник на шарнире `tailPivot`, обсидиановые глаза и аддитивное кольцо брызг входа/выхода из воды) и сборка `buildDolphinPod(4)` на влажно-глянцевом `MeshPhysicalMaterial` (`clearcoat`, шероховатость `0.24`) с параболической кинематикой прыжков над волнами, колебанием хвоста, креном и полным `dispose()`.
- В `src/scene/NavalGymScene.ts`: стая дельфинов подключена к сцене, обновляется покадрово без аллокаций через привязанный `boundSampleOceanY` с отсечением на `reduceEffects` и `graphicsQuality === 'low'`, и освобождается в `dispose()`.
- В `src/scene/shipBuilder.test.ts`: добавлены юнит-тесты для `createDolphinGeometries` (проверка направленности рострума на `-Z` и корректности геометрии) и `buildDolphinPod` (обновление прыжка над волной, переключение видимости, освобождение ресурсов).
- Ожидаемый эффект: на кильватере и волнах вокруг флагмана оживает морская фауна с плавной анимацией выпрыгивания и брызгами, углубляя масштаб и живость океана.
**Проверка инвариантов:** Логика боя, хитбоксы, физика парусного хода, аудиодвижок и разделение React/Three.js не затронуты; `compile_applet`, `tsc --noEmit`, 151/151 юнит-тестов и визуальная проверка в headless Chromium (`c2-pass18-dolphins.png`, `c2-pass18-combat.png`, 0 ошибок и 0 предупреждений в консоли) прошли успешно.







