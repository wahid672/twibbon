import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mail, Key, ArrowLeft, Send, CheckCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

type Step = 'email' | 'code' | 'success'

const LoginWithCode: React.FC = () => {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  React.useEffect(() => {
    let interval: NodeJS.Timeout
    if (resendCooldown > 0) {
      interval = setInterval(() => {
        setResendCooldown(prev => prev - 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [resendCooldown])

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!email.trim()) {
      setError('Email harus diisi')
      return
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Format email tidak valid')
      return
    }

    setLoading(true)
    
    try {
      // Generate and send auth code
      const { data, error: rpcError } = await supabase
        .rpc('generate_auth_code', { user_email: email })
      
      if (rpcError) throw rpcError
      
      // Send magic link via Supabase Auth
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
          data: {
            auth_code: data
          }
        }
      })
      
      if (authError) throw authError
      
      setStep('code')
      setResendCooldown(60) // 60 seconds cooldown
      
    } catch (error: any) {
      console.error('Error sending code:', error)
      setError('Gagal mengirim kode: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!code.trim()) {
      setError('Kode verifikasi harus diisi')
      return
    }
    
    if (code.length !== 6) {
      setError('Kode verifikasi harus 6 digit')
      return
    }

    setLoading(true)
    
    try {
      // Verify auth code
      const { data: verifyData, error: verifyError } = await supabase
        .rpc('verify_auth_code', { 
          user_email: email, 
          input_code: code 
        })
      
      if (verifyError) throw verifyError
      
      if (!verifyData) {
        setError('Kode verifikasi tidak valid atau sudah kedaluwarsa')
        return
      }
      
      // Sign in with OTP token
      const { data: authData, error: authError } = await supabase.auth.verifyOtp({
        email: email,
        token: code,
        type: 'email'
      })
      
      if (authError) {
        // Fallback: create session manually if OTP verification fails
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .single()
        
        if (userError || !userData) {
          // Create new user
          const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert({
              email: email,
              full_name: email.split('@')[0],
              created_at: new Date().toISOString()
            })
            .select()
            .single()
          
          if (createError) throw createError
          setUser(newUser)
        } else {
          setUser(userData)
        }
      } else {
        // Use authenticated user from Supabase Auth
        if (authData.user) {
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('email', authData.user.email)
            .single()
          
          if (userData) {
            setUser(userData)
          }
        }
      }
      
      setStep('success')
      
      // Redirect after success
      setTimeout(() => {
        navigate('/')
      }, 2000)
      
    } catch (error: any) {
      console.error('Error verifying code:', error)
      setError('Gagal memverifikasi kode: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    if (resendCooldown > 0) return
    
    setError('')
    setLoading(true)
    
    try {
      const { data, error: rpcError } = await supabase
        .rpc('generate_auth_code', { user_email: email })
      
      if (rpcError) throw rpcError
      
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
          data: {
            auth_code: data
          }
        }
      })
      
      if (authError) throw authError
      
      setResendCooldown(60)
      alert('Kode baru telah dikirim ke email Anda')
      
    } catch (error: any) {
      console.error('Error resending code:', error)
      setError('Gagal mengirim ulang kode: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <button
                onClick={() => step === 'email' ? navigate('/login') : setStep('email')}
                className="absolute left-8 text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-2xl font-bold text-gray-900">
                {step === 'email' && 'Login dengan Kode'}
                {step === 'code' && 'Masukkan Kode Verifikasi'}
                {step === 'success' && 'Login Berhasil!'}
              </h2>
            </div>
            <p className="text-gray-600">
              {step === 'email' && 'Masukkan email Anda untuk menerima kode verifikasi'}
              {step === 'code' && `Kode verifikasi telah dikirim ke ${email}`}
              {step === 'success' && 'Anda akan dialihkan ke halaman utama'}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Email Step */}
          {step === 'email' && (
            <form onSubmit={handleSendCode} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="nama@email.com"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Mengirim Kode...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Kirim Kode Verifikasi
                  </>
                )}
              </button>
            </form>
          )}

          {/* Code Verification Step */}
          {step === 'code' && (
            <form onSubmit={handleVerifyCode} className="space-y-6">
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                  Kode Verifikasi (6 digit)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Key className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="code"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-center text-lg tracking-widest"
                    placeholder="123456"
                    maxLength={6}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Memverifikasi...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Verifikasi Kode
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || loading}
                  className="text-sm text-indigo-600 hover:text-indigo-500 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 
                    ? `Kirim ulang dalam ${resendCooldown}s`
                    : 'Kirim ulang kode'
                  }
                </button>
              </div>
            </form>
          )}

          {/* Success Step */}
          {step === 'success' && (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <CheckCircle className="w-16 h-16 text-green-500" />
              </div>
              <p className="text-lg font-medium text-gray-900">Login berhasil!</p>
              <p className="text-gray-600">Anda akan dialihkan ke halaman utama...</p>
              <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
            </div>
          )}

          {/* Footer */}
          {step === 'email' && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Sudah punya akun?{' '}
                <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
                  Login dengan password
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginWithCode