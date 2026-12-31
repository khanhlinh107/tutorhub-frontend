import { useState } from 'react'
import { isPicture } from '../files/describe'
import { DownloadButton } from '../files/DownloadButton'
import { FileList } from '../files/FileList'
import { Picture } from '../files/Picture'
import type { Submission } from './api'

/** What the student handed in. Photographed pages open here one by one, other files are downloaded. */
export function WorkCard({ work: { content, files } }: { work: Pick<Submission, 'content' | 'files'> }) {
  const pages = files.filter(isPicture)
  const documents = files.filter((file) => !isPicture(file))
  const [index, setIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const page = pages.at(index)
  return (
    <section className="card">
      <h2>Bài làm</h2>
      {content && <p className="long-text">{content}</p>}
      {documents.length > 0 && <FileList files={documents} />}
      {page && (
        <>
          <div className="actions page-buttons">
            {pages.length > 1 &&
              pages.map((file, i) => (
                <button
                  key={file.id}
                  type="button"
                  className={`btn btn-secondary btn-small ${i === index ? 'is-chosen' : ''}`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                >
                  Trang {i + 1}
                </button>
              ))}
            <button
              type="button"
              className="btn btn-secondary btn-small"
              aria-pressed={zoomed}
              onClick={() => setZoomed(!zoomed)}
            >
              {zoomed ? 'Thu nhỏ' : 'Phóng to'}
            </button>
            <DownloadButton file={page} />
          </div>
          <div
            className={`picture-frame ${zoomed ? 'is-zoomed' : ''}`}
            role="region"
            aria-label="Ảnh bài làm"
            tabIndex={0}
          >
            <Picture key={page.id} file={page} />
          </div>
        </>
      )}
    </section>
  )
}
