/** 800.000đ */
export const formatMoney = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`

/** +100.000đ or −100.000đ, for corrections. */
export const formatSigned = (amount: number) => `${amount < 0 ? '−' : '+'}${formatMoney(Math.abs(amount))}`

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
const GROUPS = ['', 'nghìn', 'triệu', 'tỷ']

/** Reads 1–999. After a higher group the hundreds are always named: "không trăm linh năm". */
function readGroup(value: number, afterHigher: boolean): string {
  const [hundreds, tens, units] = [Math.floor(value / 100), Math.floor(value / 10) % 10, value % 10]
  const words: string[] = []
  if (hundreds > 0 || afterHigher) words.push(DIGITS[hundreds], 'trăm')
  if (tens === 1) words.push('mười')
  else if (tens > 1) words.push(DIGITS[tens], 'mươi')
  else if (units > 0 && words.length > 0) words.push('linh')
  if (units === 1 && tens > 1) words.push('mốt')
  else if (units === 5 && tens > 0) words.push('lăm')
  else if (units > 0) words.push(DIGITS[units])
  return words.join(' ')
}

/** 500000 to "Năm trăm nghìn đồng", as written on receipts. */
export function amountInWords(amount: number): string {
  const words: string[] = []
  for (let unit = GROUPS.length - 1; unit >= 0; unit--) {
    const group = Math.floor(amount / 1000 ** unit) % 1000
    if (group > 0) words.push(readGroup(group, words.length > 0), GROUPS[unit])
    // Without it 1.000.500 would read like 1.500.000.
    else if (words.length > 0 && amount % 1000 ** unit > 0) words.push('không', GROUPS[unit])
  }
  const text = words.filter(Boolean).join(' ') || 'không'
  return `${text[0].toUpperCase()}${text.slice(1)} đồng`
}
