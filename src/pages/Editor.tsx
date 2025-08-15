import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import * as fabric from 'fabric'
import { Upload, Download, RotateCcw, RotateCw, ZoomIn, ZoomOut, Move, Save, ArrowLeft } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useTemplateStore } from '../store/templateStore'
import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/supabase'

export default function Editor() {
  const { templateId } = useParams<{ templateId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { templates, fetchTemplates } = useTemplateStore()
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [template, setTemplate] = useState<Tables<'templates'> | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [userPhoto, setUserPhoto] = useState<fabric.Image | null>(null)
  const [templateImage, setTemplateImage] = useState<fabric.Image | null>(null)

  useEffect(() => {
    if (templates.length === 0) {
      fetchTemplates()
    }
  }, [])

  useEffect(() => {
    if (templateId && templates.length > 0) {
      const foundTemplate = templates.find(t => t.id === templateId)
      if (foundTemplate) {
        setTemplate(foundTemplate)
        initializeCanvas(foundTemplate)
      } else {
        navigate('/templates')
      }
    }
  }, [templateId, templates, navigate])

  const initializeCanvas = async (template: Tables<'templates'>) => {
    if (!canvasRef.current) return

    // Initialize Fabric.js canvas
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 800,
      height: 800,
      backgroundColor: '#ffffff',
    })
    fabricCanvasRef.current = canvas

    // Load template image if available
    if (template.image_url) {
      try {
        const img = await loadImage(template.image_url)
        img.set({
          selectable: false,
          evented: false,
          lockMovementX: true,
          lockMovementY: true,
          lockRotation: true,
          lockScalingX: true,
          lockScalingY: true,
        })
        
        // Scale template to fit canvas
        const scale = Math.min(canvas.width! / img.width!, canvas.height! / img.height!)
        img.scale(scale)
        img.set({
          left: canvas.width! / 2,
          top: canvas.height! / 2,
          originX: 'center',
          originY: 'center'
        })
        
        canvas.add(img)
        canvas.sendObjectToBack(img)
        setTemplateImage(img)
      } catch (error) {
        console.error('Error loading template:', error)
      }
    }

    setLoading(false)
  }

  const loadImage = (url: string): Promise<fabric.Image> => {
    return new Promise((resolve, reject) => {
      fabric.Image.fromURL(url, {
        crossOrigin: 'anonymous'
      }).then((img) => {
        resolve(img)
      }).catch((error) => {
        reject(error)
      })
    })
  }

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !fabricCanvasRef.current) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const dataURL = e.target?.result as string
      
      fabric.Image.fromURL(dataURL).then((img) => {
        if (!fabricCanvasRef.current) return
        
        // Remove existing user photo
        if (userPhoto) {
          fabricCanvasRef.current.remove(userPhoto)
        }
        
        // Scale image to fit canvas while maintaining aspect ratio
        const canvas = fabricCanvasRef.current
        const scale = Math.min(
          (canvas.width! * 0.8) / img.width!,
          (canvas.height! * 0.8) / img.height!
        )
        
        img.set({
          scaleX: scale,
          scaleY: scale,
          left: canvas.width! / 2,
          top: canvas.height! / 2,
          originX: 'center',
          originY: 'center',
        })
        
        canvas.add(img)
        
        // Send user photo to back, but keep template on top
        if (templateImage) {
          canvas.sendObjectToBack(img)
          canvas.bringObjectToFront(templateImage)
        }
        
        setUserPhoto(img)
        canvas.setActiveObject(img)
        canvas.renderAll()
      }).catch((error) => {
        console.error('Error loading image:', error)
      })
    }
    reader.readAsDataURL(file)
  }

  const handleRotate = (direction: 'left' | 'right') => {
    if (!userPhoto || !fabricCanvasRef.current) return
    
    const angle = direction === 'left' ? -90 : 90
    userPhoto.rotate(userPhoto.angle! + angle)
    fabricCanvasRef.current.renderAll()
  }

  const handleZoom = (direction: 'in' | 'out') => {
    if (!userPhoto || !fabricCanvasRef.current) return
    
    const factor = direction === 'in' ? 1.1 : 0.9
    const newScaleX = userPhoto.scaleX! * factor
    const newScaleY = userPhoto.scaleY! * factor
    
    userPhoto.set({
      scaleX: newScaleX,
      scaleY: newScaleY,
    })
    fabricCanvasRef.current.renderAll()
  }

  const handleReset = () => {
    if (!userPhoto || !fabricCanvasRef.current) return
    
    const canvas = fabricCanvasRef.current
    const scale = Math.min(
      (canvas.width! * 0.8) / userPhoto.width!,
      (canvas.height! * 0.8) / userPhoto.height!
    )
    
    userPhoto.set({
      scaleX: scale,
      scaleY: scale,
      left: canvas.width! / 2,
      top: canvas.height! / 2,
      angle: 0,
    })
    canvas.renderAll()
  }

  const handleSave = async () => {
    if (!fabricCanvasRef.current || !user || !template) return
    
    setSaving(true)
    try {
      // Generate image data
      const dataURL = fabricCanvasRef.current.toDataURL({
        format: 'png',
        quality: 1,
        multiplier: 2, // Higher resolution
      })
      
      // Convert to blob
      const response = await fetch(dataURL)
      const blob = await response.blob()
      
      // Upload to Supabase Storage
      const fileName = `${user.id}/${Date.now()}.png`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('user-works')
        .upload(fileName, blob, {
          contentType: 'image/png',
          upsert: false,
        })
      
      if (uploadError) throw uploadError
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('user-works')
        .getPublicUrl(fileName)
      
      // Save to database
      const { error: dbError } = await supabase
        .from('user_works')
        .insert({
          user_id: user.id,
          template_id: template.id,
          result_image_url: publicUrl,
        })
      
      if (dbError) throw dbError
      
      // Update template download count
      await supabase
        .from('templates')
        .update({ download_count: template.download_count + 1 })
        .eq('id', template.id)
      
      alert('Twibbon berhasil disimpan!')
      navigate('/my-works')
    } catch (error) {
      console.error('Error saving twibbon:', error)
      alert('Terjadi kesalahan saat menyimpan twibbon')
    } finally {
      setSaving(false)
    }
  }

  const handleDownload = () => {
    if (!fabricCanvasRef.current) return
    
    const dataURL = fabricCanvasRef.current.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2,
    })
    
    const link = document.createElement('a')
    link.download = `twibbon-${template?.name || 'custom'}.png`
    link.href = dataURL
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Template tidak ditemukan</h2>
          <button
            onClick={() => navigate('/templates')}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            Kembali ke Template
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/templates')}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Kembali
              </button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{template.name}</h1>
                <p className="text-sm text-gray-600">Editor Twibbon</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleDownload}
                disabled={!userPhoto}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              {user && (
                <button
                  onClick={handleSave}
                  disabled={!userPhoto || saving}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Simpan
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Tools Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
              {/* Upload Photo */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">Unggah Foto</h3>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors"
                >
                  <Upload className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">Pilih Foto</span>
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  Format: JPG, PNG. Maksimal 5MB
                </p>
              </div>

              {/* Photo Controls */}
              {userPhoto && (
                <>
                  <div className="border-t pt-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Kontrol Foto</h3>
                    
                    {/* Rotation */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rotasi
                      </label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRotate('left')}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Kiri
                        </button>
                        <button
                          onClick={() => handleRotate('right')}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <RotateCw className="w-4 h-4" />
                          Kanan
                        </button>
                      </div>
                    </div>

                    {/* Zoom */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Zoom
                      </label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleZoom('out')}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <ZoomOut className="w-4 h-4" />
                          Kecil
                        </button>
                        <button
                          onClick={() => handleZoom('in')}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <ZoomIn className="w-4 h-4" />
                          Besar
                        </button>
                      </div>
                    </div>

                    {/* Reset */}
                    <button
                      onClick={handleReset}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <Move className="w-4 h-4" />
                      Reset Posisi
                    </button>
                  </div>
                </>
              )}

              {/* Instructions */}
              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-900 mb-4">Petunjuk</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Unggah foto Anda</li>
                  <li>• Seret untuk memindahkan posisi</li>
                  <li>• Gunakan kontrol untuk menyesuaikan</li>
                  <li>• Simpan atau download hasil</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex justify-center">
                <div className="border-2 border-gray-200 rounded-lg overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    className="max-w-full h-auto"
                  />
                </div>
              </div>
              
              {!userPhoto && (
                <div className="text-center mt-8">
                  <p className="text-gray-500 mb-4">
                    Unggah foto Anda untuk mulai membuat twibbon
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                  >
                    Pilih Foto
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}