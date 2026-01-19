import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import VehicleHelperPage from './pages/VehicleHelperPage'
import AreaChatPage from './pages/AreaChatPage'
import { useUserStore } from './store/useUserStore'

function App() {
  const { isLoggedIn } = useUserStore()

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/vehicle" element={<VehicleHelperPage />} />
        <Route path="/vehicle/area/:areaId" element={<AreaChatPage />} />
        <Route
          path="/"
          element={<Navigate to={isLoggedIn ? '/vehicle' : '/login'} replace />}
        />
      </Routes>
    </Router>
  )
}

export default App
