import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatSize, problemOf } from './describe'
import { shrinkPicture } from './shrinkPicture'

const MB = 1024 * 1024
const fileOf = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('chosen files', () => {
  it('writes sizes the way people read them', () => {
    expect([1, 35_000, 1.2 * MB, 10 * MB].map(formatSize)).toEqual(['1 KB', '34 KB', '1,2 MB', '10 MB'])
  })

  it('refuses at once what the server would refuse', () => {
    expect(problemOf(fileOf('bang-diem.xlsx', 'application/vnd.ms-excel', 10))).toContain('Chỉ nhận tệp PDF')
    expect(problemOf(fileOf('de.pdf', 'application/pdf', 0))).toBe('Tệp này trống.')
    expect(problemOf(fileOf('de.pdf', 'application/pdf', 11 * MB))).toBe('Tệp nặng 11 MB, quá mức 10 MB.')
    expect(problemOf(fileOf('DE.DOCX', '', 10))).toBeUndefined()
    // It gets smaller before it is sent.
    expect(problemOf(fileOf('anh.jpg', 'image/jpeg', 11 * MB))).toBeUndefined()
  })
})

describe('photos of a phone', () => {
  const photo = fileOf('IMG_0001.png', 'image/png', 3 * MB)

  it('become smaller before they are sent', async () => {
    const context = { fillRect: vi.fn(), drawImage: vi.fn() }
    vi.stubGlobal('createImageBitmap', async () => ({ width: 4800, height: 3600, close() {} }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) =>
      done(new Blob(['small'], { type })),
    )
    const smaller = await shrinkPicture(photo)
    expect([smaller.name, smaller.type, smaller.size]).toEqual(['IMG_0001.jpg', 'image/jpeg', 5])
    expect(context.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2400, 1800)
  })

  it('stay as they are when they are small or the browser cannot read them', async () => {
    const small = fileOf('trang-1.jpg', 'image/jpeg', MB)
    const open = vi.fn().mockRejectedValue(new Error('unreadable'))
    vi.stubGlobal('createImageBitmap', open)
    expect(await shrinkPicture(small)).toBe(small)
    expect(open).not.toHaveBeenCalled()
    expect(await shrinkPicture(photo)).toBe(photo)
  })
})
