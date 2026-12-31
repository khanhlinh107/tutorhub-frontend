import { canShrink } from './describe'

const SMALL_ENOUGH_BYTES = 2 * 1024 * 1024
/** A photographed page is still easy to read and to enlarge. */
const LONGEST_SIDE = 2400
const QUALITY = 0.85

/** Phone cameras make pictures of 5 to 15 MB. Smaller ones arrive sooner and are never refused for their size. */
export async function shrinkPicture(file: File): Promise<File> {
  if (!canShrink(file) || file.size <= SMALL_ENOUGH_BYTES) return file
  try {
    const picture = await createImageBitmap(file)
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(picture.width * scale)
    canvas.height = Math.round(picture.height * scale)
    const context = canvas.getContext('2d')!
    context.fillStyle = '#fff' // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    picture.close()
    const smaller = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
    if (!smaller || smaller.size >= file.size) return file
    return new File([smaller], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: smaller.type })
  } catch {
    return file // This browser cannot read it. The server decides about the original.
  }
}
