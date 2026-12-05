/** Tiêu đề trang + mô tả + nút thao tác bên phải. */
export default function PageHeader({ title, description, extra }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {extra && <div>{extra}</div>}
    </div>
  )
}
