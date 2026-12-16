// Демо-данные, кроме посёлков: проекты домов, ипотечные программы, заявки, туры 360°.
import type { L10n } from './villages'

const t = (ru: string, en: string): L10n => ({ ru, en })

export type Material = 'timber' | 'aerated' | 'frame'

export interface HouseSeed {
  slug: string
  name: L10n
  area: number
  floors: 1 | 2
  bedrooms: number
  baths: number
  material: Material
  price: number // под ключ, ₽
  days: number // срок строительства
  plotMin: number // минимальный участок, соток
  img: string
  lead: L10n
  rooms: { name: L10n; m2: number; floor: 1 | 2 }[]
  includes: L10n[]
}

const R = {
  living: t('Кухня-гостиная', 'Kitchen-living room'),
  bed: t('Спальня', 'Bedroom'),
  master: t('Спальня с гардеробной', 'Master bedroom'),
  bath: t('Санузел', 'Bathroom'),
  hall: t('Прихожая', 'Entrance hall'),
  tech: t('Котельная', 'Boiler room'),
  office: t('Кабинет', 'Study'),
  terrace: t('Терраса', 'Terrace'),
  sauna: t('Сауна', 'Sauna'),
  hallway: t('Холл', 'Hall'),
}

const BASE_INCLUDES = [
  t('Проект и привязка к участку', 'Design and site adaptation'),
  t('Фундамент, стены, кровля, окна', 'Foundation, walls, roof, windows'),
  t('Отопление, водоснабжение, электрика', 'Heating, plumbing, electrics'),
  t('Фасад и чистовая отделка', 'Facade and interior finish'),
]

export const HOUSES: HouseSeed[] = [
  {
    slug: 'ryabina-64',
    name: t('Рябина 64', 'Ryabina 64'),
    area: 64,
    floors: 1,
    bedrooms: 2,
    baths: 1,
    material: 'frame',
    price: 4_900_000,
    days: 90,
    plotMin: 6,
    img: '/img/h-ryabina.jpg',
    lead: t('Компактный дом для молодой семьи или на выходные: две спальни, светлая кухня-гостиная и терраса на закат.', 'A compact house for a young family or weekends: two bedrooms, a bright kitchen-living room and a sunset terrace.'),
    rooms: [
      { name: R.living, m2: 26, floor: 1 }, { name: R.bed, m2: 12, floor: 1 }, { name: R.bed, m2: 10, floor: 1 },
      { name: R.bath, m2: 5, floor: 1 }, { name: R.hall, m2: 6, floor: 1 }, { name: R.tech, m2: 3, floor: 1 },
    ],
    includes: BASE_INCLUDES,
  },
  {
    slug: 'sosna-86',
    name: t('Сосна 86', 'Sosna 86'),
    area: 86,
    floors: 1,
    bedrooms: 3,
    baths: 1,
    material: 'timber',
    price: 7_200_000,
    days: 120,
    plotMin: 8,
    img: '/img/h-sosna.jpg',
    lead: t('Одноэтажный дом из клеёного бруса: без лестниц, с панорамным окном в гостиной и тёплым деревом внутри.', 'A single-storey glued-timber house: no stairs, a panoramic living-room window and warm wood inside.'),
    rooms: [
      { name: R.living, m2: 32, floor: 1 }, { name: R.master, m2: 15, floor: 1 }, { name: R.bed, m2: 11, floor: 1 },
      { name: R.bed, m2: 10, floor: 1 }, { name: R.bath, m2: 7, floor: 1 }, { name: R.hall, m2: 8, floor: 1 }, { name: R.tech, m2: 3, floor: 1 },
    ],
    includes: BASE_INCLUDES,
  },
  {
    slug: 'kedr-112',
    name: t('Кедр 112', 'Kedr 112'),
    area: 112,
    floors: 1,
    bedrooms: 3,
    baths: 2,
    material: 'aerated',
    price: 8_900_000,
    days: 150,
    plotMin: 10,
    img: '/img/h-kedr.jpg',
    lead: t('Дом из газобетона для семьи с детьми: три спальни, кабинет для удалённой работы и два санузла.', 'An aerated-concrete family house: three bedrooms, a study for remote work and two bathrooms.'),
    rooms: [
      { name: R.living, m2: 38, floor: 1 }, { name: R.master, m2: 16, floor: 1 }, { name: R.bed, m2: 12, floor: 1 },
      { name: R.bed, m2: 12, floor: 1 }, { name: R.office, m2: 9, floor: 1 }, { name: R.bath, m2: 6, floor: 1 },
      { name: R.bath, m2: 5, floor: 1 }, { name: R.hall, m2: 10, floor: 1 }, { name: R.tech, m2: 4, floor: 1 },
    ],
    includes: BASE_INCLUDES,
  },
  {
    slug: 'olha-140',
    name: t('Ольха 140', 'Olkha 140'),
    area: 140,
    floors: 2,
    bedrooms: 4,
    baths: 2,
    material: 'frame',
    price: 10_400_000,
    days: 150,
    plotMin: 10,
    img: '/img/h-olha.jpg',
    lead: t('Двухэтажный каркасный дом: гостиная и гостевая спальня внизу, детские и мастер-спальня наверху.', 'A two-storey frame house: living room and guest bedroom downstairs, kids’ rooms and master bedroom upstairs.'),
    rooms: [
      { name: R.living, m2: 40, floor: 1 }, { name: R.bed, m2: 12, floor: 1 }, { name: R.bath, m2: 6, floor: 1 },
      { name: R.hall, m2: 10, floor: 1 }, { name: R.tech, m2: 4, floor: 1 }, { name: R.master, m2: 20, floor: 2 },
      { name: R.bed, m2: 14, floor: 2 }, { name: R.bed, m2: 14, floor: 2 }, { name: R.bath, m2: 8, floor: 2 }, { name: R.hallway, m2: 12, floor: 2 },
    ],
    includes: BASE_INCLUDES,
  },
  {
    slug: 'bereza-168',
    name: t('Берёза 168', 'Bereza 168'),
    area: 168,
    floors: 2,
    bedrooms: 4,
    baths: 3,
    material: 'aerated',
    price: 13_600_000,
    days: 180,
    plotMin: 12,
    img: '/img/h-bereza.jpg',
    lead: t('Просторный дом из газобетона с сауной, кабинетом и большой террасой — для большой семьи и гостей.', 'A spacious aerated-concrete house with a sauna, a study and a large terrace — for a big family and guests.'),
    rooms: [
      { name: R.living, m2: 46, floor: 1 }, { name: R.office, m2: 12, floor: 1 }, { name: R.sauna, m2: 8, floor: 1 },
      { name: R.bath, m2: 7, floor: 1 }, { name: R.hall, m2: 12, floor: 1 }, { name: R.tech, m2: 5, floor: 1 },
      { name: R.master, m2: 22, floor: 2 }, { name: R.bed, m2: 15, floor: 2 }, { name: R.bed, m2: 14, floor: 2 },
      { name: R.bed, m2: 12, floor: 2 }, { name: R.bath, m2: 8, floor: 2 }, { name: R.bath, m2: 7, floor: 2 },
    ],
    includes: BASE_INCLUDES,
  },
  {
    slug: 'el-205',
    name: t('Ель 205', 'El 205'),
    area: 205,
    floors: 2,
    bedrooms: 5,
    baths: 3,
    material: 'timber',
    price: 18_900_000,
    days: 210,
    plotMin: 14,
    img: '/img/h-el.jpg',
    lead: t('Дом из клеёного бруса со вторым светом и панорамным остеклением: участок у воды или в лесу раскрывается полностью.', 'A glued-timber house with a double-height living room and panoramic glazing that fully opens up a waterfront or forest plot.'),
    rooms: [
      { name: R.living, m2: 58, floor: 1 }, { name: R.bed, m2: 14, floor: 1 }, { name: R.office, m2: 12, floor: 1 },
      { name: R.sauna, m2: 9, floor: 1 }, { name: R.bath, m2: 8, floor: 1 }, { name: R.hall, m2: 14, floor: 1 },
      { name: R.tech, m2: 6, floor: 1 }, { name: R.master, m2: 26, floor: 2 }, { name: R.bed, m2: 16, floor: 2 },
      { name: R.bed, m2: 15, floor: 2 }, { name: R.bed, m2: 13, floor: 2 }, { name: R.bath, m2: 9, floor: 2 }, { name: R.hallway, m2: 5, floor: 2 },
    ],
    includes: BASE_INCLUDES,
  },
]

export interface ProgramSeed {
  code: 'family' | 'rural' | 'it' | 'market'
  name: L10n
  rate: number // % годовых
  minDown: number // % первоначального взноса
  maxLoan: number // ₽
  maxYears: number
  who: L10n
}

// Ставки и лимиты — для примера, правятся в админке.
export const PROGRAMS: ProgramSeed[] = [
  {
    code: 'rural',
    name: t('Сельская ипотека', 'Rural mortgage'),
    rate: 3,
    minDown: 20,
    maxLoan: 6_000_000,
    maxYears: 25,
    who: t('Дом на сельской территории: подходят все посёлки «Версты» в Вологодском округе', 'A house in a rural area: all Versta villages in the Vologda district qualify'),
  },
  {
    code: 'family',
    name: t('Семейная ипотека', 'Family mortgage'),
    rate: 6,
    minDown: 20,
    maxLoan: 6_000_000,
    maxYears: 30,
    who: t('Семьи с ребёнком до 6 лет, строительство по договору подряда', 'Families with a child under 6, building under a contractor agreement'),
  },
  {
    code: 'it',
    name: t('IT-ипотека', 'IT mortgage'),
    rate: 6,
    minDown: 20,
    maxLoan: 9_000_000,
    maxYears: 30,
    who: t('Сотрудники аккредитованных IT-компаний', 'Employees of accredited IT companies'),
  },
  {
    code: 'market',
    name: t('Рыночная ипотека', 'Standard mortgage'),
    rate: 17.9,
    minDown: 15,
    maxLoan: 30_000_000,
    maxYears: 30,
    who: t('Без ограничений: участок, дом или участок с домом', 'No restrictions: a plot, a house or both'),
  },
]

export interface LeadSeed {
  ago: string
  kind: 'viewing' | 'plot' | 'mortgage' | 'callback' | 'house'
  name: string
  phone: string
  message?: string
  village?: string
  plot?: number
  payload?: Record<string, unknown>
  lang?: 'ru' | 'en'
  page?: string
  status: 'new' | 'work' | 'viewing' | 'deal' | 'lost'
}

export const DEMO_LEADS: LeadSeed[] = [
  { ago: '-35 minutes', kind: 'plot', name: 'Анна Смирнова', phone: '+7 921 140-22-18', village: 'kubenskiy-bereg', plot: 10, message: 'Хотим участок у воды, посмотреть в субботу', status: 'new', page: '/villages/kubenskiy-bereg' },
  { ago: '-3 hours', kind: 'mortgage', name: 'Игорь Белов', phone: '+7 911 502-77-40', village: 'molochnoe-pole', plot: 31, payload: { program: 'rural', price: 7_390_000, down: 1_500_000, years: 20, monthly: 32_690 }, status: 'new', page: '/mortgage' },
  { ago: '-1 day', kind: 'viewing', name: 'Ekaterina Volkova', phone: '+7 931 300-14-55', village: 'semenkovo-park', message: 'Can we visit on Sunday morning?', lang: 'en', status: 'work', page: '/en/villages/semenkovo-park' },
  { ago: '-2 days', kind: 'house', name: 'Сергей Комаров', phone: '+7 900 512-63-08', message: 'Интересует «Кедр 112» на участке в Прилуцких садах', village: 'prilutskie-sady', status: 'viewing', page: '/houses/kedr-112' },
  { ago: '-4 days', kind: 'plot', name: 'Мария и Денис Орловы', phone: '+7 921 733-90-12', village: 'prilutskie-sady', plot: 23, status: 'deal', page: '/villages/prilutskie-sady' },
  { ago: '-6 days', kind: 'callback', name: 'Олег', phone: '+7 911 044-55-21', message: 'Перезвоните после 18:00', status: 'lost', page: '/' },
  { ago: '-8 days', kind: 'viewing', name: 'Наталья Кузнецова', phone: '+7 931 811-07-36', village: 'lostinskaya-roshcha', message: 'Остались участки у реки?', status: 'deal', page: '/villages/lostinskaya-roshcha' },
]

export interface TourScene {
  id: string
  title: L10n
  img: string
  yaw?: number
  hotspots: { pitch: number; yaw: number; to?: string; text: L10n }[]
}
export type Tour = { first: string; scenes: TourScene[] }

export const TOURS: Record<string, Tour> = {
  'kubenskiy-bereg': {
    first: 'shore',
    scenes: [
      {
        id: 'shore',
        title: t('Пляж и причал', 'Beach and pier'),
        img: '/tour/kubena-shore.jpg',
        yaw: 0,
        hotspots: [
          { pitch: -4, yaw: 130, to: 'street', text: t('На Береговую улицу', 'To Shore Street') },
          { pitch: -2, yaw: -120, text: t('Пляж: 120 м песка, спасательная вышка, лавочки', 'Beach: 120 m of sand, lifeguard tower, benches') },
        ],
      },
      {
        id: 'street',
        title: t('Береговая улица', 'Shore Street'),
        img: '/tour/kubena-street.jpg',
        yaw: 0,
        hotspots: [
          { pitch: -4, yaw: 180, to: 'shore', text: t('К пляжу', 'To the beach') },
          { pitch: -3, yaw: 20, to: 'forest', text: t('В сосновый лес', 'Into the pine forest') },
          { pitch: -6, yaw: -70, text: t('Свободные участки первой линии — 12–15 соток', 'Free first-line plots, 12–15 sotkas') },
        ],
      },
      {
        id: 'forest',
        title: t('Лес за посёлком', 'Forest behind the village'),
        img: '/tour/kubena-forest.jpg',
        yaw: 0,
        hotspots: [{ pitch: -4, yaw: 170, to: 'street', text: t('Обратно на улицу', 'Back to the street') }],
      },
    ],
  },
}
