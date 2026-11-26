import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Shell from '../components/Shell'
import StatCard from '../components/StatCard'
import { apiRequest } from '../function/api/apiClient'

export default function AdminDashboard() {
  const [accountList, setAccountList] = useState([
    { name: 'Nguyễn Minh An', email: 'student@exam.vn', role: 'Sinh viên', status: 'Hoạt động' },
    { name: 'Trần Thu Hương', email: 'teacher@exam.vn', role: 'Giảng viên', status: 'Hoạt động' },
    { name: 'Lê Hải Nam', email: 'nam@exam.vn', role: 'Sinh viên', status: 'Bị khóa' },
  ])
  const [catalogStats, setCatalogStats] = useState({ subjects: null, exams: null })
  const [catalogError, setCatalogError] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([apiRequest('/api/subjects?page=1&limit=1'), apiRequest('/api/exams')])
      .then(([subjects, exams]) => {
        if (active) setCatalogStats({ subjects: subjects.pagination.total, exams: exams.length })
      })
      .catch(error => { if (active) setCatalogError(error.message) })
    return () => { active = false }
  }, [])

  const toggleStatus = index => setAccountList(accountList.map((account, accountIndex) =>
    accountIndex === index ? { ...account, status: account.status === 'Hoạt động' ? 'Bị khóa' : 'Hoạt động' } : account))

  return (
    <Shell title="Quản trị hệ thống">
      <section className="stats-grid">
        <StatCard icon="♙" value="—" label="Sinh viên" tone="blue" />
        <StatCard icon="♜" value="—" label="Giảng viên" tone="purple" />
        <StatCard icon="▦" value={catalogStats.subjects ?? '…'} label="Môn học" tone="green" />
        <StatCard icon="▣" value={catalogStats.exams ?? '…'} label="Đề thi" tone="orange" />
      </section>
      {catalogError && <p className="login-error" role="alert">{catalogError}</p>}
      <section className="admin-catalog-link">
        <div><p className="eyebrow">PHÂN LOẠI THEO MÔN</p><h2>Kho đề thi</h2><p>Xem các đề Toán cao cấp và Triết học được nhóm theo môn học.</p></div>
        <Link className="primary" to="/admin/exams">Xem đề thi <span aria-hidden="true">→</span></Link>
      </section>
      <div className="table-card">
        <div className="section-head"><div><p className="eyebrow">QUẢN LÝ</p><h2>Tài khoản người dùng</h2></div><button className="primary">+ Thêm tài khoản</button></div>
        <table>
          <thead><tr><th>Người dùng</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>{accountList.map((account, index) => <tr key={account.email}><td><strong>{account.name}</strong><small>{account.email}</small></td><td>{account.role}</td><td><span className={`status ${account.status === 'Hoạt động' ? 'active' : 'closed'}`}>{account.status}</span></td><td><button className="secondary small" onClick={() => toggleStatus(index)}>{account.status === 'Hoạt động' ? 'Khóa' : 'Mở khóa'}</button></td></tr>)}</tbody>
        </table>
      </div>
    </Shell>
  )
}

export function SubjectManager() {
  const [subjects, setSubjects] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ subjectCode: '', subjectName: '', description: '' })
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      apiRequest(`/api/subjects?page=${page}&limit=10&search=${encodeURIComponent(search)}`)
        .then(result => {
          if (!active) return
          setSubjects(result.data)
          setPagination(result.pagination)
        })
        .catch(requestError => { if (active) setError(requestError.message) })
        .finally(() => { if (active) setLoading(false) })
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [page, refresh, search])

  function openForm(subject) {
    setEditingId(subject?._id || '')
    setForm(subject
      ? { subjectCode: subject.subjectCode, subjectName: subject.subjectName, description: subject.description || '' }
      : { subjectCode: '', subjectName: '', description: '' })
    setFormError('')
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  async function saveSubject(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await apiRequest(editingId ? `/api/subjects/${editingId}` : '/api/subjects', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      })
      setShowForm(false)
      setSuccess(editingId ? 'Đã cập nhật môn học.' : 'Đã thêm môn học.')
      if (!editingId) setPage(1)
      setRefresh(value => value + 1)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteSubject(subject) {
    if (!window.confirm(`Xóa môn học "${subject.subjectName}"?`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/subjects/${subject._id}`, { method: 'DELETE' })
      setSuccess('Đã xóa môn học.')
      setPage(1)
      setRefresh(value => value + 1)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit))

  return (
    <Shell title="Quản lý môn học">
      <section className="toolbar subject-toolbar">
        <div><p className="eyebrow">DANH MỤC</p><h2>Môn học</h2><p>Thêm, cập nhật và tìm kiếm môn học trong hệ thống.</p></div>
        <div className="subject-toolbar-actions">
          <input className="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} placeholder="Tìm theo mã hoặc tên môn..." aria-label="Tìm môn học" />
          <button className="primary" onClick={() => openForm(null)}>+ Thêm môn học</button>
        </div>
      </section>
      {error && <p className="login-error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">{success}</p>}
      <div className="table-card subject-table">
        <table>
          <thead><tr><th>Mã môn</th><th>Tên môn</th><th>Mô tả</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead>
          <tbody>
            {loading
              ? <tr><td colSpan="5">Đang tải danh mục môn học...</td></tr>
              : subjects.length
                ? subjects.map(subject => (
                  <tr key={subject._id}>
                    <td><span className="subject-code">{subject.subjectCode}</span></td>
                    <td><strong>{subject.subjectName}</strong></td>
                    <td>{subject.description || '—'}</td>
                    <td>{new Date(subject.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td><div className="subject-row-actions"><button className="secondary small" onClick={() => openForm(subject)}>Sửa</button><button className="secondary small danger-text" onClick={() => deleteSubject(subject)}>Xóa</button></div></td>
                  </tr>
                ))
                : <tr><td colSpan="5" className="empty-subjects">{search ? 'Không tìm thấy môn học phù hợp.' : 'Chưa có môn học nào. Hãy thêm môn học đầu tiên.'}</td></tr>}
          </tbody>
        </table>
        <div className="pagination-controls">
          <span>{pagination.total} môn học</span>
          <div><button className="secondary small" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Trước</button><span>Trang {page}/{totalPages}</span><button className="secondary small" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}>Sau</button></div>
        </div>
      </div>
      {showForm && (
        <div className="modal-backdrop">
          <form className="modal subject-modal" onSubmit={saveSubject}>
            <p className="eyebrow">DANH MỤC MÔN HỌC</p>
            <h2>{editingId ? 'Cập nhật môn học' : 'Thêm môn học'}</h2>
            <label>Mã môn học<input value={form.subjectCode} onChange={event => setForm({ ...form, subjectCode: event.target.value })} maxLength="32" required /></label>
            <label>Tên môn học<input value={form.subjectName} onChange={event => setForm({ ...form, subjectName: event.target.value })} maxLength="120" required /></label>
            <label>Mô tả<textarea value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} maxLength="500" rows="4" /></label>
            {formError && <p className="login-error" role="alert">{formError}</p>}
            <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShowForm(false)}>Hủy</button><button className="primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu môn học'}</button></div>
          </form>
        </div>
      )}
    </Shell>
  )
}

export function AdminExamCatalog() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/exams')
      .then(data => { if (active) setExams(data) })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const groupedExams = exams.reduce((groups, exam) => {
    const subjectName = exam.subjectId?.subjectName || 'Chưa phân môn'
    if (!groups[subjectName]) groups[subjectName] = []
    groups[subjectName].push(exam)
    return groups
  }, {})

  return (
    <Shell title="Đề thi theo môn">
      <section className="toolbar"><div><p className="eyebrow">NGÂN HÀNG ĐỀ THI</p><h2>Danh sách đề thi</h2><p>Đề thi được phân nhóm theo môn học.</p></div></section>
      {error && <p className="login-error" role="alert">{error}</p>}
      {loading && <p>Đang tải danh sách đề thi...</p>}
      {!loading && !error && !exams.length && <div className="table-card empty-exam-catalog">Chưa có đề thi nào trong hệ thống.</div>}
      <div className="subject-exam-groups">
        {Object.entries(groupedExams).map(([subjectName, subjectExams]) => (
          <section className="subject-exam-group" key={subjectName}>
            <div className="section-head"><div><p className="eyebrow">MÔN HỌC</p><h2>{subjectName}</h2></div><span className="subject-exam-count">{subjectExams.length} đề</span></div>
            <div className="admin-exam-grid">
              {subjectExams.map(exam => (
                <article className="admin-exam-card" key={exam._id}>
                  <div><span className="subject-code">{exam.examCode}</span><span className="exam-question-count">{exam.totalQuestions} câu</span></div>
                  <h3>{exam.title}</h3>
                  <p>{exam.durationMinutes} phút <span>•</span> Tối đa {exam.maxAttempts} lượt</p>
                  <small>{new Date(exam.startTime).toLocaleDateString('vi-VN')} – {new Date(exam.endTime).toLocaleDateString('vi-VN')}</small>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Shell>
  )
}
