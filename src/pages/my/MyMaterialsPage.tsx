import { PageHeader } from '../../components/PageHeader'
import { SelectField } from '../../components/Field'
import { MaterialList } from '../../features/materials/MaterialList'
import { useMyStudent } from '../../features/portal/useMyStudent'

export function MyMaterialsPage() {
  const { id, classes } = useMyStudent()
  return (
    <>
      <PageHeader title="Tài liệu" />
      <MaterialList
        studentId={id}
        classFilter={
          classes.length > 1
            ? (value, onChange) => (
                <SelectField label="Lớp" value={value} onChange={(event) => onChange(event.target.value)}>
                  <option value="">Tất cả lớp</option>
                  {classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectField>
              )
            : undefined
        }
        empty="Lớp chưa có tài liệu nào."
      />
    </>
  )
}
