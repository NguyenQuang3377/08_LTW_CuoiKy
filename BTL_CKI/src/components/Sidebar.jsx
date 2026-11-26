import { NavLink } from 'react-router-dom'
import Logo from './Logo'

export default function Sidebar({ role }) {
  const links = role === 'student'
    ? [['/student', 'Tổng quan', '⌂'], ['/student/exams', 'Kỳ thi của tôi', '▣'], ['/student/history', 'Lịch sử thi', '◷']]
    : role === 'teacher'
      ? [['/teacher', 'Tổng quan', '⌂'], ['/teacher/questions', 'Ngân hàng câu hỏi', '☷'], ['/teacher/exams', 'Quản lý đề thi', '▣'], ['/teacher/results', 'Thống kê', '▥']]
      : [['/admin', 'Tổng quan', '⌂'], ['/admin/users', 'Tài khoản', '♙'], ['/admin/subjects', 'Môn học', '◈'], ['/admin/exams', 'Đề thi theo môn', '▣']]

  return (
    <aside className="sidebar">
      <Logo />
      <nav>
        {links.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === `/${role}`} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <span className="nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-help">
        <b>Cần hỗ trợ?</b>
        <span>Liên hệ phòng đào tạo</span>
        <button>Liên hệ ngay</button>
      </div>
    </aside>
  )
}
