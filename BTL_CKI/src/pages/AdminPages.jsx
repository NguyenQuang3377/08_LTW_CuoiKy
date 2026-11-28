import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Shell from '../components/Shell'
import StatCard from '../components/StatCard'
import { apiRequest } from '../function/api/apiClient'

function AdminStatsNav() {
  const [counts, setCounts] = useState({ students: null, teachers: null, subjects: null, exams: null })
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/api/users?role=student&page=1&limit=1'),
      apiRequest('/api/users?role=teacher&page=1&limit=1'),
      apiRequest('/api/subjects?page=1&limit=1'),
      apiRequest('/api/exams'),
    ])
      .then(([students, teachers, subjects, exams]) => {
        if (active) {
          setCounts({
            students: students.pagination.total,
            teachers: teachers.pagination.total,
            subjects: subjects.pagination.total,
            exams: exams.length,
          })
        }
      })
      .catch(requestError => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [])

  return (
    <>
      {error && <p className="login-error" role="alert">{error}</p>}
      <section className="stats-grid admin-stats-grid">
        <Link className="admin-stat-link" to="/admin/users?role=student">
          <StatCard icon="♙" value={counts.students ?? '…'} label="Sinh viên" tone="blue" />
        </Link>
        <Link className="admin-stat-link" to="/admin/users?role=teacher">
          <StatCard icon="♜" value={counts.teachers ?? '…'} label="Giảng viên" tone="purple" />
        </Link>
        <Link className="admin-stat-link" to="/admin/subjects">
          <StatCard icon="▦" value={counts.subjects ?? '…'} label="Môn học" tone="green" />
        </Link>
        <Link className="admin-stat-link" to="/admin/exams">
          <StatCard icon="▣" value={counts.exams ?? '…'} label="Đề thi" tone="orange" />
        </Link>
      </section>
    </>
  )
}

export default function AdminDashboard() {
  const [searchParams] = useSearchParams()
  const requestedRole = searchParams.get('role')
  const selectedRole = ['student', 'teacher'].includes(requestedRole) ? requestedRole : ''
  const [accountList, setAccountList] = useState([])
  const [accountLoading, setAccountLoading] = useState(true)
  const [accountError, setAccountError] = useState('')
  useEffect(() => {
    let active = true
    apiRequest('/api/users?page=1&limit=100')
      .then(users => { if (active) setAccountList(users.data) })
      .catch(error => { if (active) setAccountError(error.message) })
      .finally(() => { if (active) setAccountLoading(false) })
    return () => { active = false }
  }, [])

  async function toggleStatus(account) {
    const status = account.status === 'locked' ? 'active' : 'locked'
    setAccountError('')
    try {
      const updated = await apiRequest(`/api/users/${account._id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setAccountList(current => current.map(item => item._id === updated._id ? updated : item))
    } catch (error) {
      setAccountError(error.message)
    }
  }

  async function deleteAccount(account) {
    if (!window.confirm(`Xóa tài khoản "${account.username}"?`)) return
    setAccountError('')
    try {
      await apiRequest(`/api/users/${account._id}`, { method: 'DELETE' })
      setAccountList(current => current.filter(item => item._id !== account._id))
    } catch (error) {
      setAccountError(error.message)
    }
  }

  const displayedAccounts = selectedRole
    ? accountList.filter(account => account.role === selectedRole)
    : accountList

  return (
    <Shell title={selectedRole === 'student' ? 'Quản lý sinh viên' : selectedRole === 'teacher' ? 'Quản lý giảng viên' : 'Quản trị hệ thống'}>
      <AdminStatsNav />
      {!selectedRole && (
        <>
          <section className="admin-catalog-link">
            <div><p className="eyebrow">PHÂN LOẠI THEO MÔN</p><h2>Kho đề thi</h2><p>Xem các đề Toán cao cấp và Triết học được nhóm theo môn học.</p></div>
            <Link className="primary" to="/admin/exams">Xem đề thi <span aria-hidden="true">→</span></Link>
          </section>
        </>
      )}
      <div className="table-card">
        <div className="section-head">
          <div><p className="eyebrow">QUẢN LÝ</p><h2>{selectedRole === 'student' ? 'Danh sách sinh viên' : selectedRole === 'teacher' ? 'Danh sách giảng viên' : 'Tài khoản người dùng'}</h2></div>
          {selectedRole && <Link className="secondary small" to="/admin">← Quay lại tổng quan</Link>}
        </div>
        {accountError && <p className="login-error" role="alert">{accountError}</p>}
        <table>
          <thead><tr><th>Người dùng</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>{accountLoading
            ? <tr><td colSpan="4">Đang tải tài khoản...</td></tr>
            : displayedAccounts.length
              ? displayedAccounts.map(account => (
              <tr key={account._id}>
                <td><strong>{account.username}</strong><small>{account.email || 'Không có email'}</small></td>
                <td>{account.role === 'student' ? 'Sinh viên' : account.role === 'teacher' ? 'Giảng viên' : 'Quản trị'}</td>
                <td><span className={`status ${account.status === 'locked' ? 'closed' : 'active'}`}>{account.status === 'locked' ? 'Bị khóa' : 'Hoạt động'}</span></td>
                <td>
                  {account.role !== 'admin' && (
                    <>
                      <button className="secondary small" onClick={() => toggleStatus(account)}>{account.status === 'locked' ? 'Mở khóa' : 'Khóa'}</button>
                      {' '}
                      <button className="secondary small danger-text" onClick={() => deleteAccount(account)}>Xóa</button>
                    </>
                  )}
                </td>
              </tr>
              ))
              : <tr><td colSpan="4">Không có {selectedRole === 'student' ? 'sinh viên' : selectedRole === 'teacher' ? 'giảng viên' : 'tài khoản'} nào.</td></tr>}</tbody>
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
      <AdminStatsNav />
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

export function TrashManager() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadTrash() {
    setLoading(true)
    setError('')
    try {
      setGroups(await apiRequest('/api/trash'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiRequest('/api/trash')
      .then(data => { if (active) setGroups(data) })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function restore(group) {
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/trash/${group.id}/restore`, { method: 'POST' })
      setSuccess('Đã khôi phục dữ liệu.')
      await loadTrash()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function permanentlyDelete(group) {
    const name = group.subjects[0]?.name
      || group.exams[0]?.title
      || group.questions[0]?.content
      || 'dữ liệu này'
    if (!window.confirm(`Xóa vĩnh viễn "${name}" và dữ liệu liên quan? Thao tác này không thể hoàn tác.`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/trash/${group.id}`, { method: 'DELETE' })
      setSuccess('Đã xóa vĩnh viễn dữ liệu.')
      await loadTrash()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function getGroupName(group) {
    if (group.subjects.length) return group.subjects[0].name
    if (group.exams.length) return group.exams.map(exam => exam.title).join(', ')
    return group.questions.map(question => question.content).join(', ')
  }

  return (
    <Shell title="Thùng rác">
      <AdminStatsNav />
      <section className="toolbar">
        <div><p className="eyebrow">DỮ LIỆU ĐÃ XÓA</p><h2>Thùng rác</h2><p>Dữ liệu tự xóa vĩnh viễn sau 30 ngày kể từ ngày chuyển vào đây.</p></div>
      </section>
      {error && <p className="login-error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">{success}</p>}
      {loading && <p>Đang tải Thùng rác...</p>}
      {!loading && !groups.length && <div className="table-card">Thùng rác đang trống.</div>}
      <div className="table-card">
        <table>
          <thead><tr><th>Mục đã xóa</th><th>Dữ liệu liên quan</th><th>Ngày xóa</th><th>Thao tác</th></tr></thead>
          <tbody>{groups.map(group => {
            const deletedAt = new Date(group.deletedAt)
            const relatedCount = group.exams.length + group.questions.length
            return (
              <tr key={group.id}>
                <td>
                  <strong>{getGroupName(group)}</strong>
                  {group.subjects.length > 0 && <small>Môn học · {group.subjects[0].code}</small>}
                  {!group.subjects.length && group.exams.length > 0 && <small>Đề thi</small>}
                  {!group.subjects.length && !group.exams.length && <small>Câu hỏi</small>}
                </td>
                <td>
                  {group.subjects.length
                    ? `${group.exams.length} đề thi, ${group.questions.length} câu hỏi`
                    : `${relatedCount} mục`}
                </td>
                <td>{deletedAt.toLocaleDateString('vi-VN')}<small>Còn {group.daysRemaining} ngày</small></td>
                <td>
                  <button className="secondary small" onClick={() => restore(group)}>Khôi phục</button>
                  {' '}
                  <button className="secondary small danger-text" onClick={() => permanentlyDelete(group)}>Xóa vĩnh viễn</button>
                </td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
    </Shell>
  )
}

export function AdminExamCatalog() {
  const [exams, setExams] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importFile, setImportFile] = useState(null)
  const [importForm, setImportForm] = useState({
    title: '',
    examCode: '',
    subjectId: '',
    durationMinutes: 60,
    startTime: '',
    endTime: '',
    maxAttempts: 1,
    isShuffled: true,
  })

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/api/exams'),
      apiRequest('/api/subjects?page=1&limit=100'),
    ])
      .then(([examData, subjectData]) => {
        if (!active) return
        setExams(examData)
        setSubjects(subjectData.data)
      })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const groupedExams = new Map(subjects.map(subject => [
    subject._id,
    { id: subject._id, subjectName: subject.subjectName, exams: [] },
  ]))
  exams.forEach(exam => {
    const subjectId = exam.subjectId?._id || exam.subjectId
    const groupId = subjectId || 'unassigned'
    if (!groupedExams.has(groupId)) {
      groupedExams.set(groupId, {
        id: groupId,
        subjectName: exam.subjectId?.subjectName || 'Chưa phân môn',
        exams: [],
      })
    }
    groupedExams.get(groupId).exams.push(exam)
  })

  async function importExam(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!importFile) {
      setError('Vui lòng chọn file Excel.')
      return
    }
    if (!importFile.name.toLowerCase().endsWith('.xlsx') || importFile.size > 10 * 1024 * 1024) {
      setError('Chỉ nhận file .xlsx có dung lượng tối đa 10 MB.')
      return
    }

    setImporting(true)
    try {
      const metadata = {
        ...importForm,
        startTime: new Date(importForm.startTime).toISOString(),
        endTime: new Date(importForm.endTime).toISOString(),
      }
      const query = new URLSearchParams({ metadata: JSON.stringify(metadata) })
      const result = await apiRequest(`/api/exams/import?${query}`, {
        method: 'POST',
        body: importFile,
        headers: { 'Content-Type': 'application/octet-stream' },
      })
      setExams(current => [result.exam, ...current])
      setSuccess(`Đã tạo đề thi và nhập ${result.importedQuestions} câu hỏi vào môn học đã chọn.`)
      setShowImport(false)
      setImportFile(null)
      setImportForm(current => ({ ...current, title: '', examCode: '' }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <Shell title="Đề thi theo môn">
      <AdminStatsNav />
      <section className="toolbar">
        <div><p className="eyebrow">NGÂN HÀNG ĐỀ THI</p><h2>Danh sách đề thi</h2><p>Đề thi được phân nhóm theo môn học.</p></div>
        <button className="primary" disabled={!subjects.length} onClick={() => {
          setError('')
          setImportForm(current => ({ ...current, subjectId: current.subjectId || subjects[0]?._id || '' }))
          setShowImport(true)
        }}>+ Import đề từ Excel</button>
      </section>
      {error && <p className="login-error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">{success}</p>}
      {loading && <p>Đang tải danh sách đề thi...</p>}
      {!loading && !error && !groupedExams.size && <div className="table-card empty-exam-catalog">Chưa có môn học nào trong hệ thống.</div>}
      <div className="subject-exam-groups">
        {[...groupedExams.values()].map(({ id, subjectName, exams: subjectExams }) => (
          <section className="subject-exam-group" key={id}>
            <div className="section-head"><div><p className="eyebrow">MÔN HỌC</p><h2>{subjectName}</h2></div><span className="subject-exam-count">{subjectExams.length} đề</span></div>
            {subjectExams.length
              ? <div className="admin-exam-grid">
                {subjectExams.map(exam => (
                  <article className="admin-exam-card" key={exam._id}>
                    <div><span className="subject-code">{exam.examCode}</span><span className="exam-question-count">{exam.totalQuestions} câu</span></div>
                    <h3>{exam.title}</h3>
                    <p>{exam.durationMinutes} phút <span>•</span> Tối đa {exam.maxAttempts} lượt</p>
                    <small>{new Date(exam.startTime).toLocaleDateString('vi-VN')} – {new Date(exam.endTime).toLocaleDateString('vi-VN')}</small>
                  </article>
                ))}
              </div>
              : <div className="table-card empty-exam-catalog">Môn học này chưa có đề thi.</div>}
          </section>
        ))}
      </div>
      {showImport && (
        <div className="modal-backdrop">
          <form className="modal exam-import-modal" onSubmit={importExam}>
            <p className="eyebrow">NHẬP ĐỀ THI</p>
            <h2>Import đề từ Excel</h2>
            <p>File cần có sheet “Câu hỏi” theo mẫu Toán hoặc Triết hiện có. Các câu hỏi được thêm vào môn đã chọn.</p>
            <label>Môn học
              <select value={importForm.subjectId} onChange={event => setImportForm({ ...importForm, subjectId: event.target.value })} required>
                <option value="">Chọn môn học</option>
                {subjects.map(subject => <option key={subject._id} value={subject._id}>{subject.subjectName}</option>)}
              </select>
            </label>
            <label>Tên đề thi<input value={importForm.title} onChange={event => setImportForm({ ...importForm, title: event.target.value })} required /></label>
            <label>Mã đề<input value={importForm.examCode} onChange={event => setImportForm({ ...importForm, examCode: event.target.value })} required /></label>
            <div className="form-row">
              <label>Thời lượng (phút)<input type="number" min="1" value={importForm.durationMinutes} onChange={event => setImportForm({ ...importForm, durationMinutes: event.target.value })} required /></label>
              <label>Số lượt thi<input type="number" min="1" value={importForm.maxAttempts} onChange={event => setImportForm({ ...importForm, maxAttempts: event.target.value })} required /></label>
            </div>
            <div className="form-row">
              <label>Thời gian mở<input type="datetime-local" value={importForm.startTime} onChange={event => setImportForm({ ...importForm, startTime: event.target.value })} required /></label>
              <label>Thời gian đóng<input type="datetime-local" value={importForm.endTime} onChange={event => setImportForm({ ...importForm, endTime: event.target.value })} required /></label>
            </div>
            <label><input type="checkbox" checked={importForm.isShuffled} onChange={event => setImportForm({ ...importForm, isShuffled: event.target.checked })} /> Đảo thứ tự câu hỏi</label>
            <label>File Excel (.xlsx, tối đa 10 MB)
              <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={event => setImportFile(event.target.files?.[0] || null)} required />
            </label>
            <div className="modal-actions">
              <button type="button" className="secondary" disabled={importing} onClick={() => setShowImport(false)}>Hủy</button>
              <button className="primary" disabled={importing}>{importing ? 'Đang nhập...' : 'Nhập và tạo đề'}</button>
            </div>
          </form>
        </div>
      )}
    </Shell>
  )
}
