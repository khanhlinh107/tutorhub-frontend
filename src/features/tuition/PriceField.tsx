import { MoneyField } from '../../components/Field'

/** Whole thousands from 1.000 to 100.000.000, the range the server accepts. */
const PATTERN = String.raw`(\d{1,3}|\d{1,2}\.\d{3}|100\.000)\.000`

export function PriceField(props: {
  label: string
  placeholder?: string
  required?: boolean
  value: number | null
  onChange: (value: number | null) => void
}) {
  return <MoneyField pattern={PATTERN} title="Số tròn nghìn, từ 1.000 đến 100.000.000" {...props} />
}
