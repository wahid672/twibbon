import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Share2, Trash2, Eye, Plus, Search, Filter, Grid, List } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/supabase'

type UserWork = Tables<'user_works'> & {
  templates: Tables<'templates'> | null
}

export default function MyWorks() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  
  const [works, setWorks] = useState<UserWork[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedWork, setSelectedWork] = useState<UserWork | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    fetchWorks()
  }, [user, navigate])

  const fetchWorks = async () => {
    if (!user) return
    
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('user_works')
        .select(`
          *,
          templates (
            id,
            name,
            preview_url
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setWorks(data || [])
    } catch (error) {
      console.error('Error fetching works:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (work: UserWork) => {
    try {
      const { error } = await supabase
        .from('user_works')
        .delete()
        .eq('id', work.id)

      if (error) throw error
      
      setWorks(works.filter(w => w.id !== work.id))
      setShowDeleteModal(false)
      setSelectedWork(null)
    } catch (error) {
      console.error('Error deleting work:', error)
    }
  }

  const handleDownload = async (work: UserWork) => {
    if (!work.result_image_url) return

    try {
      const response = await fetch(work.result_image_url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `twibbon-${work.id}.png`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Error downloading work:', error)
    }
  }

  const handleShare = async (work: UserWork) => {
    if (navigator.share && work.result_image_url) {
      try {
        await navigator.share({
          title: 'Twibbon Saya',
          text: 'Lihat twibbon yang saya buat!',
          url: work.result_image_url,
        })
      } catch (error) {
        console.error('Error sharing:', error)
      }
    } else {
      // Fallback: copy to clipboard
      if (work.result_image_url) {
        navigator.clipboard.writeText(work.result_image_url)
        alert('Link berhasil disalin ke clipboard!')
      }
    }
  }

  const filteredWorks = works.filter(work => {
    if (!searchQuery) return true
    return work.templates?.name.toLowerCase().includes(searchQuery.toLowerCase())
  })

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Karya Saya</h1>
              <p className="text-gray-600 mt-2">Kelola dan bagikan twibbon yang telah Anda buat</p>
            </div>
            <div className="mt-4 sm:mt-0">
              <button
                onClick={() => navigate('/templates')}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Buat Twibbon Baru
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Cari karya..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* View Mode */}
          <div className="flex items-center gap-4">
            <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-3 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-3 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Results Info */}
        <div className="mb-6">
          <p className="text-gray-600">
            Menampilkan {filteredWorks.length} dari {works.length} karya
          </p>
        </div>

        {/* Works Grid/List */}
        {loading ? (
          <div className={`grid gap-6 ${
            viewMode === 'grid'
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1'
          }`}>
            {[...Array(8)].map((_, index) => (
              <div key={index} className="bg-white rounded-xl shadow-sm overflow-hidden animate-pulse">
                {viewMode === 'grid' ? (
                  <>
                    <div className="aspect-square bg-gray-200"></div>
                    <div className="p-4">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </>
                ) : (
                  <div className="flex p-4">
                    <div className="w-24 h-24 bg-gray-200 rounded-lg mr-4"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : filteredWorks.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {works.length === 0 ? 'Belum ada karya' : 'Tidak ada karya ditemukan'}
            </h3>
            <p className="text-gray-600 mb-6">
              {works.length === 0 
                ? 'Mulai buat twibbon pertama Anda dengan memilih template yang tersedia'
                : 'Coba ubah kata kunci pencarian'
              }
            </p>
            <button
              onClick={() => navigate('/templates')}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
            >
              Buat Twibbon Sekarang
            </button>
          </div>
        ) : (
          <div className={`grid gap-6 ${
            viewMode === 'grid'
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1'
          }`}>
            {filteredWorks.map((work) => (
              <div
                key={work.id}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden"
              >
                {viewMode === 'grid' ? (
                  <>
                    <div className="aspect-square bg-gray-100 relative overflow-hidden group">
                      {work.result_image_url ? (
                        <img
                          src={work.result_image_url}
                          alt={work.templates?.name || 'Twibbon'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Eye className="w-12 h-12 text-gray-400" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200"></div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2 truncate">
                        {work.templates?.name || 'Template Tidak Ditemukan'}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Dibuat {new Date(work.created_at).toLocaleDateString('id-ID')}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDownload(work)}
                          className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        <button
                          onClick={() => handleShare(work)}
                          className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Share2 className="w-4 h-4 text-gray-600" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedWork(work)
                            setShowDeleteModal(true)
                          }}
                          className="p-2 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex p-4">
                    <div className="w-24 h-24 bg-gray-100 rounded-lg mr-4 flex-shrink-0 overflow-hidden">
                      {work.result_image_url ? (
                        <img
                          src={work.result_image_url}
                          alt={work.templates?.name || 'Twibbon'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Eye className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 mb-2 truncate">
                        {work.templates?.name || 'Template Tidak Ditemukan'}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Dibuat {new Date(work.created_at).toLocaleDateString('id-ID')}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDownload(work)}
                          className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        <button
                          onClick={() => handleShare(work)}
                          className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Share2 className="w-4 h-4 text-gray-600" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedWork(work)
                            setShowDeleteModal(true)
                          }}
                          className="p-2 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Delete Modal */}
        {showDeleteModal && selectedWork && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Hapus Karya
              </h3>
              <p className="text-gray-600 mb-6">
                Apakah Anda yakin ingin menghapus karya "{selectedWork.templates?.name}"? 
                Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowDeleteModal(false)
                    setSelectedWork(null)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={() => handleDelete(selectedWork)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}