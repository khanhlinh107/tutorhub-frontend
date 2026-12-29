import { Field } from '../../components/Field'
import { today } from '../../lib/form'
import type { Guardian, StudentDetail } from './api'

export function StudentFields({ student }: { student?: StudentDetail }) {
  return (
    <>
      <Field
        label="Họ và tên học sinh"
        name="fullName"
        required
        maxLength={120}
        autoComplete="off"
        defaultValue={student?.fullName}
      />
      <Field
        label="Ngày sinh"
        name="dateOfBirth"
        type="date"
        min="1900-01-01"
        max={today()}
        defaultValue={student?.dateOfBirth ?? ''}
      />
      <Field
        label="Mã học sinh"
        name="code"
        maxLength={30}
        pattern="[A-Za-z0-9._\-]+"
        title="Chữ cái không dấu, chữ số, dấu chấm, gạch ngang hoặc gạch dưới"
        placeholder={student ? undefined : 'Để trống để tự tạo'}
        required={student !== undefined}
        autoComplete="off"
        defaultValue={student?.code}
      />
    </>
  )
}

export function GuardianFields({ guardian }: { guardian?: Guardian }) {
  const locked = guardian?.account === 'ACTIVE'
  return (
    <>
      <Field
        label="Họ và tên phụ huynh"
        name="fullName"
        required
        maxLength={120}
        autoComplete="off"
        defaultValue={guardian?.fullName}
      />
      <Field
        label="Số điện thoại"
        name="phone"
        type="tel"
        maxLength={20}
        pattern="\+?[0-9][0-9 .\-]{7,18}"
        title="8 đến 19 chữ số, có thể bắt đầu bằng dấu +"
        autoComplete="off"
        defaultValue={guardian?.phone ?? ''}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        maxLength={254}
        autoComplete="off"
        readOnly={locked}
        hint={locked ? 'Phụ huynh đang dùng email này để đăng nhập nên không đổi được.' : 'Cần có để mời tài khoản.'}
        defaultValue={guardian?.email ?? ''}
      />
    </>
  )
}
