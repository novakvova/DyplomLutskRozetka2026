import type { IconName } from '../components/Icon'
import type { Category, Product } from '../types'

// Розділи бічного меню з макета «07 · Головна сторінка».
export const sections = [
  'Енергонезалежність',
  'Ноутбуки та комп’ютери',
  'Смартфони, ТВ і електроніка',
  'Товари для геймерів',
  'Побутова техніка',
  'Товари для дому',
  'Авто і мото',
  'Інструменти та обладнання',
  'Сантехніка та ремонт',
  'Дача, сад і город',
  'Спорт і захоплення',
  'Одяг, взуття та прикраси',
  'Краса та здоров’я',
  'Дитячі товари',
  'Зоотовари',
  'Офіс, школа, книги',
  'Побутова хімія',
] as const

// Підкатегорії мегаменю «08 · Каталог — меню категорій».
type Group = { title: string, links: string[] }
const subcategories: Record<string, { groups: Group[], promo: { icon: IconName, title: string, text: string } }> = {
  'Ноутбуки та комп’ютери': {
    groups: [
      { title: 'Ноутбуки', links: ['Ігрові ноутбуки', 'Ультрабуки', 'Для навчання та роботи', 'Apple MacBook', 'Аксесуари до ноутбуків'] },
      { title: 'Комп’ютери', links: ['Системні блоки', 'Моноблоки', 'Міні-ПК', 'Монітори'] },
      { title: 'Комплектуючі', links: ['Відеокарти', 'Процесори', 'SSD-накопичувачі', 'Оперативна пам’ять', 'Материнські плати'] },
      { title: 'Периферія', links: ['Клавіатури', 'Миші', 'Навушники та гарнітури', 'Веб-камери'] },
      { title: 'Планшети', links: ['Apple iPad', 'Samsung Galaxy Tab', 'Lenovo Tab', 'Графічні планшети'] },
      { title: 'Офісна техніка', links: ['Принтери та БФП', 'Проєктори', 'Роутери та Wi-Fi'] },
    ],
    promo: { icon: 'laptop', title: 'Тиждень ноутбуків: знижки до −30%', text: 'Тільки до 30 листопада. Оплата частинами без переплат.' },
  },
  'Смартфони, ТВ і електроніка': {
    groups: [
      { title: 'Смартфони', links: ['Samsung', 'Apple iPhone', 'Xiaomi', 'Motorola'] },
      { title: 'Телевізори', links: ['4K UHD', 'OLED', 'Smart TV', 'Кронштейни'] },
      { title: 'Аудіо', links: ['Навушники', 'Колонки', 'Саундбари'] },
      { title: 'Гаджети', links: ['Смарт-годинники', 'Фітнес-браслети', 'Павербанки'] },
    ],
    promo: { icon: 'smartphone', title: 'Обмін старого смартфона', text: 'Здайте старий телефон і отримайте знижку на новий.' },
  },
  'Енергонезалежність': {
    groups: [
      { title: 'Живлення', links: ['Зарядні станції', 'Павербанки', 'ДБЖ'] },
      { title: 'Генератори', links: ['Бензинові', 'Інверторні'] },
      { title: 'Сонячна енергія', links: ['Сонячні панелі', 'Інвертори', 'Акумулятори'] },
    ],
    promo: { icon: 'zap', title: 'Світло без перерв', text: 'Зарядні станції з оплатою частинами без переплат.' },
  },
  'Товари для геймерів': {
    groups: [
      { title: 'Ігрові ноутбуки', links: ['ASUS TUF', 'Lenovo Legion', 'Acer Nitro'] },
      { title: 'Консолі', links: ['PlayStation', 'Xbox', 'Nintendo Switch'] },
      { title: 'Аксесуари', links: ['Геймпади', 'Ігрові миші', 'Клавіатури'] },
    ],
    promo: { icon: 'gamepad', title: 'Зимовий розпродаж ігор', text: 'Знижки на консолі та аксесуари.' },
  },
}

export function sectionMenu(section: string) {
  return subcategories[section] ?? {
    groups: [],
    promo: { icon: 'package' as IconName, title: 'Безкоштовна доставка від 1 500 ₴', text: 'Нова пошта, Укрпошта або самовивіз з магазину Hopely.' },
  }
}

// Відповідність розділу макета категорії з бекенду.
const aliases: Record<string, string[]> = {
  'Ноутбуки та комп’ютери': ['Ноутбуки та комп’ютери', 'Ноутбуки'],
  'Смартфони, ТВ і електроніка': ['Смартфони, ТВ і електроніка', 'Смартфони', 'Телевізори', 'Аудіо'],
  'Побутова техніка': ['Побутова техніка'],
  'Ноутбуки': ['Ноутбуки'],
  'Смартфони': ['Смартфони'],
  'Телевізори': ['Телевізори'],
  'Для геймерів': ['Товари для геймерів'],
}

export function categoriesFor(label: string, categories: Category[]) {
  const names = aliases[label] ?? [label]
  return categories.filter((category) => names.includes(category.name))
}

export function categoryHref(label: string, categories: Category[]) {
  const match = categoriesFor(label, categories).find((category) => category.name !== label) ?? categoriesFor(label, categories)[0]
  return match ? `/catalog?category=${match.id}` : `/catalog?q=${encodeURIComponent(label)}`
}

// Іконка-замінник для товару без фото (як у картках макета).
export function productIcon(name: string, categoryName = ''): IconName {
  const text = `${name} ${categoryName}`.toLowerCase()
  if (/ноутбук|macbook|laptop/.test(text))
    return 'laptop'
  if (/смартфон|телефон|iphone|galaxy|планшет/.test(text))
    return 'smartphone'
  if (/навушник|audio|аудіо/.test(text))
    return 'headphones'
  if (/телевізор|tv/.test(text))
    return 'tv'
  if (/годинник|watch/.test(text))
    return 'watch'
  if (/консол|playstation|геймпад/.test(text))
    return 'gamepad'
  if (/зарядн|станці|ecoflow|енерго/.test(text))
    return 'zap'
  if (/диван|крісло|меблі|дім|дому/.test(text))
    return 'sofa'
  return 'package'
}

export function hasPhoto(url: string | null | undefined) {
  return Boolean(url) && !url!.endsWith('/hopely/laptop.svg')
}

export function discountOf(product: Pick<Product, 'price' | 'oldPrice'>) {
  return product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : null
}

export function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11)
    return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
    return few
  return many
}

export function goodsLabel(count: number) {
  return `${new Intl.NumberFormat('uk-UA').format(count)} ${plural(count, 'товар', 'товари', 'товарів')}`
}

export function reviewsLabel(count: number) {
  return `${count} ${plural(count, 'відгук', 'відгуки', 'відгуків')}`
}
