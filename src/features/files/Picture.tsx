import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Loaded } from '../../components/QueryState'
import { fileApi, type StoredFile } from './api'

/** A picture that needs the access token, so the browser cannot load it by its address. */
export function Picture({ file }: { file: StoredFile }) {
  const query = useQuery({
    queryKey: ['file', file.id],
    queryFn: () => fileApi.download(file.id),
    staleTime: Infinity, // a file never changes
  })
  return <Loaded query={query}>{(data) => <BlobPicture data={data} name={file.name} />}</Loaded>
}

function BlobPicture({ data, name }: { data: Blob; name: string }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(data)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [data])
  return <img ref={ref} className="picture" alt={name} />
}
