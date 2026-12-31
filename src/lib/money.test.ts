import { describe, expect, it } from 'vitest'
import { amountInWords, formatMoney, formatSigned } from './money'

describe('money', () => {
  it('writes amounts the Vietnamese way', () => {
    expect(formatMoney(1_090_000)).toBe('1.090.000đ')
    expect(formatMoney(0)).toBe('0đ')
    expect(formatSigned(100_000)).toBe('+100.000đ')
    expect(formatSigned(-46_000)).toBe('−46.000đ')
  })

  it.each([
    [0, 'Không đồng'],
    [15_000, 'Mười lăm nghìn đồng'],
    [21_000, 'Hai mươi mốt nghìn đồng'],
    [105_000, 'Một trăm linh năm nghìn đồng'],
    [500_000, 'Năm trăm nghìn đồng'],
    [923_000, 'Chín trăm hai mươi ba nghìn đồng'],
    [1_000_000, 'Một triệu đồng'],
    [1_000_500, 'Một triệu không nghìn năm trăm đồng'],
    [1_090_000, 'Một triệu không trăm chín mươi nghìn đồng'],
    [2_000_000_000, 'Hai tỷ đồng'],
  ])('reads %i for a receipt', (amount, words) => {
    expect(amountInWords(amount)).toBe(words)
  })
})
