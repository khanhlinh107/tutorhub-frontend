/** Hands data that was fetched with the access token to the browser as a download. */
export function saveFile(data: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = name
  link.click()
  // Phones ask first and read the data only after the answer.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
