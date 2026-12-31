/** A page that broke, or whose code cannot be downloaded because the network is down or a new version is out. */
export function PageError() {
  return (
    <>
      <h1>Không mở được trang này</h1>
      <p className="alert alert-error" role="alert">
        Có thể mạng bị ngắt hoặc TutorHub vừa có bản mới. Hãy tải lại trang.
      </p>
      <p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Tải lại trang
        </button>
      </p>
    </>
  )
}
