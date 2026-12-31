import { useStudyClass } from '../../features/classes/useStudyClass'
import { FeeSection } from '../../features/tuition/FeeSection'
import { InvoiceList } from '../../features/tuition/InvoiceList'

export function ClassTuitionPage() {
  const item = useStudyClass()
  return (
    <>
      <FeeSection item={item} />
      <h2>Phiếu của lớp</h2>
      <InvoiceList classId={item.id} />
    </>
  )
}
