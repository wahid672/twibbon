import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useTemplateStore } from './store/templateStore'
import Layout from './components/Layout'
import Home from './pages/Home'
import Templates from './pages/Templates'
import Editor from './pages/Editor'
import Login from './pages/Login'
import LoginWithCode from './pages/LoginWithCode'
import AuthCallback from './pages/AuthCallback'
import Register from './pages/Register'
import Profile from './pages/Profile'
import MyWorks from './pages/MyWorks'
import UploadTemplate from './pages/UploadTemplate'

function App() {
  const { initialize } = useAuthStore()
  const { fetchCategories } = useTemplateStore()

  useEffect(() => {
    initialize()
    fetchCategories()
  }, [])

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/editor/:templateId" element={<Editor />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login-code" element={<LoginWithCode />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/my-works" element={<MyWorks />} />
          <Route path="/upload-template" element={<UploadTemplate />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
