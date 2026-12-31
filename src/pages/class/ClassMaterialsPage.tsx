import { useStudyClass } from '../../features/classes/useStudyClass'
import { ManagedMaterials } from '../../features/materials/ManagedMaterials'

export function ClassMaterialsPage() {
  return <ManagedMaterials studyClass={useStudyClass()} header={(addButton) => addButton && <p>{addButton}</p>} />
}
