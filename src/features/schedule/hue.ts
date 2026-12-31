const HUES = ['blue', 'orange', 'teal', 'purple', 'pink'] as const

const KNOWN: [RegExp, (typeof HUES)[number]][] = [
  [/toan/, 'blue'],
  [/van|tieng viet/, 'orange'],
  [/anh/, 'teal'],
  [/ly/, 'purple'],
  [/hoa/, 'pink'],
]

/** CSS class with the colour of a subject. The same subject has the same colour on every screen. */
export function hueOf(subject: string): string {
  const plain = subject
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const known = KNOWN.find(([pattern]) => pattern.test(plain))
  const sum = [...plain].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return `hue-${known ? known[1] : HUES[sum % HUES.length]}`
}
