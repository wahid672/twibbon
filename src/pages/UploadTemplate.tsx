import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, Image, Save, X, Eye } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

interface TemplateForm {
  name: string
  description: string
  category_id: string
  is_premium: boolean
  frame_data: {
    width: number
    height: number
    frame_x: number
    frame_y: number
    frame_width: number
    frame_height: number
  }
}

const UploadTemplate: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [form, setForm] = useState<TemplateForm>({
    name: '',
    description: '',
    category_id: '',
    is_premium: false,
    frame_data: {
      width: 800,
      height: 800,
      frame_x: 100,
      frame_y: 100,
      frame_width: 600,
      frame_height: 600
    }
  })
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  React.useEffect(() => {
    fetchCategories()
    checkAdminAccess()
  }, [])

  const checkAdminAccess = async () => {
    if (!user) {
      navigate('/login')
      return
    }

    const { data: adminData } = await supabase
      .from('admin_users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!adminData) {
      alert('Akses ditolak. Anda bukan admin.')
      navigate('/')
    }
  }

  const fetchCategories = async () => {
    const { data } = await supabase
      .from('categories')
      .select('*')
      .order('name')
    
    if (data) setCategories(data)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran file maksimal 5MB')
        return
      }
      
      if (!file.type.startsWith('image/')) {
        alert('File harus berupa gambar')
        return
      }
      
      setSelectedFile(file)
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedFile) {
      alert('Pilih file gambar terlebih dahulu')
      return
    }
    
    if (!form.name.trim() || !form.category_id) {
      alert('Nama template dan kategori harus diisi')
      return
    }

    setUploading(true)
    
    try {
      // Upload image to Supabase Storage
      const fileExt = selectedFile.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `templates/${fileName}`
      
      const { error: uploadError } = await supabase.storage
        .from('templates')
        .upload(filePath, selectedFile)
      
      if (uploadError) throw uploadError
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('templates')
        .getPublicUrl(filePath)
      
      // Insert template data
      const { error: insertError } = await supabase
        .from('templates')
        .insert({
          name: form.name,
          description: form.description,
          image_url: publicUrl,
          category_id: form.category_id,
          is_premium: form.is_premium,
          frame_data: form.frame_data,
          uploaded_by: user?.id,
          status: 'active'
        })
      
      if (insertError) throw insertError
      
      alert('Template berhasil diupload!')
      navigate('/templates')
      
    } catch (error: any) {
      console.error('Error uploading template:', error)
      alert('Gagal mengupload template: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Upload Template Baru</h1>
            <button
              onClick={() => navigate('/templates')}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column - Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Template *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Masukkan nama template"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deskripsi
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Deskripsi template (opsional)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Kategori *
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  >
                    <option value="">Pilih kategori</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.icon} {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_premium"
                    checked={form.is_premium}
                    onChange={(e) => setForm({ ...form, is_premium: e.target.checked })}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_premium" className="ml-2 block text-sm text-gray-700">
                    Template Premium
                  </label>
                </div>

                {/* Frame Data Settings */}
                <div className="border-t pt-4">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Pengaturan Frame</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Frame X
                      </label>
                      <input
                        type="number"
                        value={form.frame_data.frame_x}
                        onChange={(e) => setForm({
                          ...form,
                          frame_data: { ...form.frame_data, frame_x: parseInt(e.target.value) || 0 }
                        })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Frame Y
                      </label>
                      <input
                        type="number"
                        value={form.frame_data.frame_y}
                        onChange={(e) => setForm({
                          ...form,
                          frame_data: { ...form.frame_data, frame_y: parseInt(e.target.value) || 0 }
                        })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Frame Width
                      </label>
                      <input
                        type="number"
                        value={form.frame_data.frame_width}
                        onChange={(e) => setForm({
                          ...form,
                          frame_data: { ...form.frame_data, frame_width: parseInt(e.target.value) || 0 }
                        })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Frame Height
                      </label>
                      <input
                        type="number"
                        value={form.frame_data.frame_height}
                        onChange={(e) => setForm({
                          ...form,
                          frame_data: { ...form.frame_data, frame_height: parseInt(e.target.value) || 0 }
                        })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Upload & Preview */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Gambar Template *
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-indigo-400 transition-colors"
                  >
                    {previewUrl ? (
                      <div className="space-y-2">
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="max-w-full max-h-48 mx-auto rounded"
                        />
                        <p className="text-sm text-gray-600">Klik untuk mengganti gambar</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="w-12 h-12 text-gray-400 mx-auto" />
                        <p className="text-gray-600">Klik untuk upload gambar</p>
                        <p className="text-xs text-gray-500">PNG, JPG maksimal 5MB</p>
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {previewUrl && (
                  <div className="border rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <Eye className="w-4 h-4 mr-1" />
                      Preview Frame
                    </h4>
                    <div className="relative bg-gray-100 rounded" style={{ aspectRatio: '1/1' }}>
                      <img
                        src={previewUrl}
                        alt="Template"
                        className="w-full h-full object-cover rounded"
                      />
                      <div
                        className="absolute border-2 border-red-500 border-dashed"
                        style={{
                          left: `${(form.frame_data.frame_x / form.frame_data.width) * 100}%`,
                          top: `${(form.frame_data.frame_y / form.frame_data.height) * 100}%`,
                          width: `${(form.frame_data.frame_width / form.frame_data.width) * 100}%`,
                          height: `${(form.frame_data.frame_height / form.frame_data.height) * 100}%`
                        }}
                      >
                        <div className="absolute inset-0 bg-red-500 bg-opacity-10 flex items-center justify-center">
                          <span className="text-xs text-red-600 font-medium bg-white px-1 rounded">
                            Foto User
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-3 pt-6 border-t">
              <button
                type="button"
                onClick={() => navigate('/templates')}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Mengupload...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Upload Template</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default UploadTemplate