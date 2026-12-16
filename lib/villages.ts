// Демо-данные: 5 посёлков застройщика «Верста» под Вологдой.
// Отсюда при первом запуске заполняется база; дальше всё правится в админке.
import type { PlanSpec } from './genplan'

export type L10n = { ru: string; en: string }

export interface VillageSeed {
  slug: string
  name: L10n
  tagline: L10n
  district: L10n
  direction: 'north' | 'east' | 'west' | 'south'
  km: number // от центра Вологды
  minutes: number // на машине
  lat: number
  lng: number
  stage: 'selling' | 'building' | 'done'
  year: number // сдача / заселение
  comms: { gas: boolean | 'soon'; power: number; water: 'central' | 'well'; sewer: 'central' | 'septic'; roads: 'asphalt' | 'gravel' }
  nature: ('lake' | 'river' | 'forest' | 'field')[]
  infra: L10n[]
  about: L10n
  cover: string // /img/…
  gallery: string[]
  tour: boolean
  mortgage: ('family' | 'rural' | 'market' | 'it')[]
  plan: PlanSpec
}

const ru = (r: string, e: string): L10n => ({ ru: r, en: e })

export const VILLAGES: VillageSeed[] = [
  {
    slug: 'kubenskiy-bereg',
    name: ru('Кубенский берег', 'Kubena Shore'),
    tagline: ru('Участки у Кубенского озера с выходом к воде', 'Plots on Lake Kubenskoye with direct water access'),
    district: ru('Вологодский округ, у с. Кубенское', 'Vologda district, near Kubenskoye'),
    direction: 'north',
    km: 32,
    minutes: 35,
    lat: 59.4318,
    lng: 39.6402,
    stage: 'selling',
    year: 2027,
    comms: { gas: 'soon', power: 15, water: 'well', sewer: 'septic', roads: 'asphalt' },
    nature: ['lake', 'forest'],
    infra: [
      ru('Свой песчаный пляж и причал', 'Private sandy beach and pier'),
      ru('Охраняемый въезд, шлагбаум и камеры', 'Gated entrance with CCTV'),
      ru('Детская площадка и зона барбекю', 'Playground and barbecue area'),
      ru('Асфальт до каждого участка', 'Paved roads to every plot'),
    ],
    about: ru(
      'Посёлок на северном берегу Кубенского озера: первая линия — с выходом к воде, остальные в пяти минутах пешком до пляжа. Сосновый лес с двух сторон, закаты над озером и полчаса до Вологды по асфальту. Электричество 15 кВт уже на участках, газ — в 2027 году.',
      'A village on the northern shore of Lake Kubenskoye: the first line has direct water access, the rest are a five-minute walk to the beach. Pine forest on two sides, sunsets over the lake and half an hour to Vologda on a paved road. 15 kW power is already on the plots, gas arrives in 2027.',
    ),
    cover: '/img/v-kubena.jpg',
    gallery: ['/img/v-kubena.jpg', '/img/g-beach.jpg', '/img/g-street.jpg', '/img/g-forest.jpg'],
    tour: true,
    mortgage: ['family', 'rural', 'market'],
    plan: {
      seed: 11,
      w: 620,
      h: 420,
      depth: 44,
      widthMin: 27,
      widthMax: 36,
      water: 'top',
      forest: true,
      streets: ['Береговая|Shore St', 'Сосновая|Pine St', 'Рыбацкая|Fishermen St', 'Причальная|Pier St'],
      zones: [
        { type: 'beach', at: [0.6, 0], count: 2 },
        { type: 'playground', at: [0.42, 0.55], count: 1 },
        { type: 'park', at: [0.62, 0.72], count: 2 },
      ],
      pricePerSotka: 95000,
      soldShare: 0.28,
      reservedShare: 0.08,
      houseShare: 0.3,
    },
  },
  {
    slug: 'prilutskie-sady',
    name: ru('Прилуцкие сады', 'Prilutsky Gardens'),
    tagline: ru('8 км от города, газ и центральный водопровод', '8 km from the city, gas and mains water'),
    district: ru('Вологодский округ, у Спасо-Прилуцкого монастыря', 'Vologda district, by the Spaso-Prilutsky Monastery'),
    direction: 'east',
    km: 8,
    minutes: 12,
    lat: 59.2625,
    lng: 39.9105,
    stage: 'building',
    year: 2026,
    comms: { gas: true, power: 15, water: 'central', sewer: 'central', roads: 'asphalt' },
    nature: ['river', 'field'],
    infra: [
      ru('Школа и детский сад — 3 км', 'School and kindergarten 3 km away'),
      ru('Автобус до центра каждые 20 минут', 'Bus to the centre every 20 minutes'),
      ru('Магазин и кофейня на въезде', 'Shop and café at the entrance'),
      ru('Освещение улиц и вывоз мусора', 'Street lighting and waste collection'),
    ],
    about: ru(
      'Посёлок для тех, кто хочет свой дом, но не готов отказаться от города: 12 минут до центра, все коммуникации центральные — газ, вода, канализация. Уже построено и заселено больше трети домов, работает магазин, по улицам ходят дети на самокатах.',
      'For those who want their own house without giving up the city: 12 minutes to the centre and all utilities on mains — gas, water, sewer. More than a third of the houses are already built and occupied, the shop is open and kids ride scooters along the streets.',
    ),
    cover: '/img/v-prilutsk.jpg',
    gallery: ['/img/v-prilutsk.jpg', '/img/g-street.jpg', '/img/g-house.jpg', '/img/g-playground.jpg'],
    tour: false,
    mortgage: ['family', 'market', 'it'],
    plan: {
      seed: 23,
      w: 560,
      h: 400,
      depth: 38,
      widthMin: 22,
      widthMax: 28,
      streets: ['Садовая|Garden St', 'Яблоневая|Apple St', 'Вишнёвая|Cherry St', 'Монастырская|Monastery St', 'Луговая|Meadow St'],
      zones: [
        { type: 'shop', at: [0.45, 1], count: 1 },
        { type: 'playground', at: [0.56, 0.5], count: 1 },
        { type: 'park', at: [0.36, 0.28], count: 2 },
      ],
      pricePerSotka: 112000,
      soldShare: 0.48,
      reservedShare: 0.09,
      houseShare: 0.75,
    },
  },
  {
    slug: 'semenkovo-park',
    name: ru('Семёнково Парк', 'Semenkovo Park'),
    tagline: ru('Лесные участки рядом с музеем деревянного зодчества', 'Forest plots next to the wooden architecture museum'),
    district: ru('Вологодский округ, у д. Семёнково', 'Vologda district, near Semenkovo'),
    direction: 'north',
    km: 12,
    minutes: 17,
    lat: 59.3058,
    lng: 39.8472,
    stage: 'selling',
    year: 2027,
    comms: { gas: 'soon', power: 15, water: 'well', sewer: 'septic', roads: 'gravel' },
    nature: ['forest'],
    infra: [
      ru('Участки с сохранёнными соснами', 'Plots with mature pines kept'),
      ru('Экотропа и лыжня зимой', 'Nature trail and ski track in winter'),
      ru('Спортплощадка и воркаут', 'Sports ground and workout area'),
      ru('Газ — 2027 год, подключение в цене', 'Gas in 2027, connection included'),
    ],
    about: ru(
      'Посёлок в сосновом лесу на краю Семёнкова: тишина, грибы за забором и лыжня зимой. На каждом участке сохраняем деревья — строить можно в пятне застройки, лес остаётся вашим. До Вологды 17 минут, до музея-заповедника «Семёнково» пешком.',
      'A village in a pine forest at the edge of Semenkovo: silence, mushrooms behind the fence and a ski track in winter. We keep the trees on every plot — you build within the building spot and the forest stays yours. 17 minutes to Vologda and walking distance to the Semenkovo open-air museum.',
    ),
    cover: '/img/v-semenkovo.jpg',
    gallery: ['/img/v-semenkovo.jpg', '/img/g-forest.jpg', '/img/g-house.jpg', '/img/g-street.jpg'],
    tour: false,
    mortgage: ['family', 'rural', 'market'],
    plan: {
      seed: 37,
      w: 600,
      h: 430,
      depth: 42,
      widthMin: 25,
      widthMax: 33,
      forest: true,
      wobble: 0.1,
      streets: ['Лесная|Forest St', 'Брусничная|Lingonberry St', 'Грибная|Mushroom St', 'Хвойная|Conifer St'],
      zones: [
        { type: 'sport', at: [0.58, 0.48], count: 2 },
        { type: 'park', at: [0.42, 0.62], count: 2 },
      ],
      pricePerSotka: 68000,
      soldShare: 0.22,
      reservedShare: 0.07,
      houseShare: 0.2,
    },
  },
  {
    slug: 'molochnoe-pole',
    name: ru('Молочное поле', 'Molochnoye Field'),
    tagline: ru('Просторные участки от 12 соток по сельской ипотеке 3%', 'Spacious plots from 12 sotkas with 3% rural mortgage'),
    district: ru('Вологодский округ, у с. Молочное', 'Vologda district, near Molochnoye'),
    direction: 'west',
    km: 14,
    minutes: 18,
    lat: 59.2895,
    lng: 39.6812,
    stage: 'selling',
    year: 2026,
    comms: { gas: true, power: 15, water: 'well', sewer: 'septic', roads: 'gravel' },
    nature: ['field', 'river'],
    infra: [
      ru('Подходит под сельскую ипотеку 3%', 'Eligible for the 3% rural mortgage'),
      ru('Газ на границе каждого участка', 'Gas at the border of every plot'),
      ru('Рядом академия, школа и поликлиника', 'Academy, school and clinic nearby'),
      ru('Пруд и зона отдыха', 'Pond and recreation area'),
    ],
    about: ru(
      'Самые просторные участки «Версты» по самой доступной цене: от 12 соток, газ уже проведён, рядом село Молочное со школой, поликлиникой и магазинами. Посёлок подходит под сельскую ипотеку 3% — платёж за участок с домом сравним с арендой квартиры.',
      'The most spacious Versta plots at the most affordable price: from 12 sotkas, gas already connected, and Molochnoye village next door with a school, clinic and shops. The village qualifies for the 3% rural mortgage — the payment for a plot with a house is comparable to renting a flat.',
    ),
    cover: '/img/v-molochnoe.jpg',
    gallery: ['/img/v-molochnoe.jpg', '/img/g-field.jpg', '/img/g-house.jpg', '/img/g-playground.jpg'],
    tour: false,
    mortgage: ['rural', 'family', 'market'],
    plan: {
      seed: 41,
      w: 680,
      h: 440,
      depth: 48,
      widthMin: 27,
      widthMax: 38,
      streets: ['Полевая|Field St', 'Молочная|Dairy St', 'Ржаная|Rye St', 'Озимая|Winter St'],
      zones: [
        { type: 'pond', at: [0.3, 0.2], count: 2 },
        { type: 'playground', at: [0.55, 0.55], count: 1 },
      ],
      pricePerSotka: 41000,
      soldShare: 0.18,
      reservedShare: 0.06,
      houseShare: 0.15,
    },
  },
  {
    slug: 'lostinskaya-roshcha',
    name: ru('Лостинская роща', 'Losta Grove'),
    tagline: ru('Последние участки в сосновой роще у реки Лосты', 'Final plots in a pine grove on the Losta river'),
    district: ru('Вологодский округ, у р. Лоста', 'Vologda district, on the Losta river'),
    direction: 'south',
    km: 10,
    minutes: 15,
    lat: 59.1742,
    lng: 39.9861,
    stage: 'done',
    year: 2025,
    comms: { gas: true, power: 15, water: 'central', sewer: 'septic', roads: 'asphalt' },
    nature: ['river', 'forest'],
    infra: [
      ru('Посёлок построен и заселён', 'The village is built and occupied'),
      ru('Спуск к реке и купальня', 'River access and bathing area'),
      ru('Освещение, асфальт, охрана', 'Lighting, paved roads, security'),
      ru('Свободна меньше пятой части участков', 'Less than a fifth of plots still available'),
    ],
    about: ru(
      'Готовый посёлок, где можно начать строиться завтра: асфальт, свет, газ и вода уже работают, соседи живут круглый год. Сосновая роща и река Лоста в двух шагах. Осталось несколько участков — в том числе у воды.',
      'A finished village where you can start building tomorrow: paved roads, lighting, gas and water are all in, and neighbours live here year-round. A pine grove and the Losta river are a short walk away. Only a few plots are left, including some by the water.',
    ),
    cover: '/img/v-losta.jpg',
    gallery: ['/img/v-losta.jpg', '/img/g-river.jpg', '/img/g-house.jpg', '/img/g-street.jpg'],
    tour: false,
    mortgage: ['family', 'market'],
    plan: {
      seed: 53,
      w: 540,
      h: 390,
      depth: 40,
      widthMin: 24,
      widthMax: 31,
      water: 'right',
      forest: true,
      streets: ['Речная|River St', 'Роща|Grove St', 'Луговая|Meadow St', 'Сосновый пер.|Pine Ln'],
      zones: [{ type: 'park', at: [0.6, 0.32], count: 2 }],
      pricePerSotka: 88000,
      soldShare: 0.72,
      reservedShare: 0.08,
      houseShare: 0.8,
    },
  },
]
