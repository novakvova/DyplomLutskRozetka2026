export function formatMoney(value: number) {
  const hasCents = Math.round(value * 100) % 100 !== 0
  const formatted = new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(value)
  return `${formatted} ₴`
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export const orderStatusLabel: Record<string, string> = {
  New: 'Нове',
  AwaitingPayment: 'Очікує оплату',
  Processing: 'Комплектується',
  Completed: 'Виконано',
  Cancelled: 'Скасовано',
}

export const deliveryLabel: Record<string, string> = {
  nova_poshta: 'Нова пошта',
  ukrposhta: 'Укрпошта',
  pickup: 'Самовивіз',
}

export const paymentLabel: Record<string, string> = {
  cash_on_delivery: 'Під час отримання',
  card: 'Карткою',
}

export function orderNumber(id: number) {
  return new Intl.NumberFormat('uk-UA').format(id)
}

export function longDate(value: string) {
  return new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)).replace(/\s*р\.$/, '')
}

// Крок трекера замовлення: Оформлено → Оплачено → Комплектується → Відправлено → Доставлено.
export function orderStep(status: string) {
  if (status === 'Completed')
    return 5
  if (status === 'Processing')
    return 2
  if (status === 'AwaitingPayment')
    return 1
  return 1
}

export function formatPhone(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '')
  if (digits.length !== 12 || !digits.startsWith('380'))
    return value ?? ''
  return `+380 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`
}
