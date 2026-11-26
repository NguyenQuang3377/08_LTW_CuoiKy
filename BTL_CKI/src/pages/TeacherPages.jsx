import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Shell from '../components/Shell'
import StatCard from '../components/StatCard'
import { apiRequest } from '../function/api/apiClient'

export function TeacherDashboard() {
  const chart = [
    { range: '0-5', count: 2 }, { range: '5-7', count: 5 }, { range: '7-8', count: 12 },
    { range: '8-9', count: 18 }, { range: '9-10', count: 9 },
  ]
  return (
    <Shell title="Bảng điều khiển">
      <section className="stats-grid">
        <StatCard icon="▦" value="124" label="Câu hỏi trong ngân hàng" tone="blue" />
        <StatCard icon="▣" value="12" label="Đề thi đã tạo" tone="purple" />
        <StatCard icon="♙" value="46" label="Sinh viên tham gia" tone="green" />
        <StatCard icon="★" value="7.8" label="Điểm trung bình" tone="orange" />
      </section>
      <div className="teacher-grid">
        <section className="chart-card wide">
          <div className="section-head"><div><p className="eyebrow">PHỔ ĐIỂM</p><h2>Thống kê kết quả kỳ thi</h2></div></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="range" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#2864ff" radius={[8, 8, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </section>
        <section className="table-card">
          <h3>Thí sinh mới nộp bài</h3>
          {['Nguyễn Minh An', 'Lê Hải Nam', 'Phạm Thanh Hoa', 'Vũ Đức Long'].map((name, index) => (
            <div className="student-row" key={name}>
              <div className="avatar">{name.split(' ').slice(-1)[0][0]}</div>
              <div><strong>{name}</strong><span>{index + 1} phút trước</span></div><b>{[8.8, 7.5, 9.2, 6.8][index]}</b>
            </div>
          ))}
        </section>
      </div>
    </Shell>
  )
}

export function QuestionManager() {
  const [list, setList] = useState([])
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ text: '', difficulty: 'easy', type: 'single' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    apiRequest('/api/questions?limit=250')
      .then(result => { if (active) setList(result.data) })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const addQuestion = async event => {
    event.preventDefault()
    if (!form.text.trim()) return
    setError('')
    try {
      const question = await apiRequest('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          content: form.text,
          options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
          correctAnswers: [0],
          difficulty: form.difficulty,
          type: form.type,
        }),
      })
      setList(current => [question, ...current])
      setShow(false)
      setForm({ text: '', difficulty: 'easy', type: 'single' })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <Shell title="Ngân hàng câu hỏi">
      <section className="toolbar"><div><p className="eyebrow">QUẢN LÝ</p><h2>Câu hỏi</h2></div><button className="primary" onClick={() => setShow(true)}>+ Thêm câu hỏi</button></section>
      {error && <p className="login-error" role="alert">{error}</p>}
      {loading && <p>Đang tải câu hỏi...</p>}
      <div className="table-card">
        <table>
          <thead><tr><th>Nội dung</th><th>Loại</th><th>Độ khó</th><th>Thao tác</th></tr></thead>
          <tbody>{list.map(question => <tr key={question._id}><td><strong>{question.content}</strong></td><td>{question.type === 'multiple' ? 'Nhiều đáp án' : 'Một đáp án'}</td><td><span className={`difficulty ${question.difficulty}`}>{({ easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' })[question.difficulty]}</span></td><td><button className="icon-button" disabled title="Chưa hỗ trợ chỉnh sửa">✎</button></td></tr>)}</tbody>
        </table>
      </div>
      {show && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={addQuestion}>
            <h2>Thêm câu hỏi</h2>
            <label>Nội dung<textarea value={form.text} onChange={event => setForm({ ...form, text: event.target.value })} required /></label>
            <div className="form-row">
              <label>Độ khó<select value={form.difficulty} onChange={event => setForm({ ...form, difficulty: event.target.value })}><option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option></select></label>
              <label>Loại<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}><option value="single">Một đáp án</option><option value="multiple">Nhiều đáp án</option></select></label>
            </div>
            <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShow(false)}>Hủy</button><button className="primary">Lưu câu hỏi</button></div>
          </form>
        </div>
      )}
    </Shell>
  )
}
