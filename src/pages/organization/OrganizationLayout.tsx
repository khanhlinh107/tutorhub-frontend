import { NavLink, Outlet } from 'react-router-dom'
import { Tabs } from '../../components/Tabs'

export function OrganizationLayout() {
  return (
    <>
      <h1>Đơn vị và gói</h1>
      <Tabs label="Phần thiết lập">
        <NavLink to="." end>
          Thông tin chung
        </NavLink>
        <NavLink to="connections">Kết nối</NavLink>
      </Tabs>
      <Outlet />
    </>
  )
}
