import { Link, Route, Routes } from 'react-router-dom'
import CameraPage from './pages/CameraPage.jsx'
import Dashboard from './pages/Dashboard.jsx'

export default function App() {
  return (
    <div className="app">
      <nav>
        <Link to="/">Statistika</Link>
        <Link to="/camera">Kamera</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/camera" element={<CameraPage />} />
      </Routes>
    </div>
  )
}
