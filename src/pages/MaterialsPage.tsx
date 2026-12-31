import { PageHeader } from '../components/PageHeader'
import { ManagedMaterials } from '../features/materials/ManagedMaterials'

export function MaterialsPage() {
  return (
    <ManagedMaterials
      header={(addButton) => (
        <PageHeader title="Tài liệu" note="Chỉ học sinh, phụ huynh và giáo viên của lớp xem được.">
          {addButton}
        </PageHeader>
      )}
    />
  )
}
