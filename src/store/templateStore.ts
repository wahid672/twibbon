import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/supabase'

interface TemplateState {
  templates: Tables<'templates'>[]
  categories: Tables<'categories'>[]
  selectedTemplate: Tables<'templates'> | null
  loading: boolean
  searchQuery: string
  selectedCategory: string | null
  fetchTemplates: () => Promise<void>
  fetchCategories: () => Promise<void>
  setSelectedTemplate: (template: Tables<'templates'> | null) => void
  setSearchQuery: (query: string) => void
  setSelectedCategory: (categoryId: string | null) => void
  getFilteredTemplates: () => Tables<'templates'>[]
}

export const useTemplateStore = create<TemplateState>((set, get) => ({
  templates: [],
  categories: [],
  selectedTemplate: null,
  loading: false,
  searchQuery: '',
  selectedCategory: null,

  fetchTemplates: async () => {
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('templates')
        .select(`
          *,
          categories (
            id,
            name,
            slug,
            icon
          )
        `)
        .order('download_count', { ascending: false })

      if (error) throw error
      set({ templates: data || [] })
    } catch (error) {
      console.error('Error fetching templates:', error)
    } finally {
      set({ loading: false })
    }
  },

  fetchCategories: async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name')

      if (error) throw error
      set({ categories: data || [] })
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  },

  setSelectedTemplate: (template) => {
    set({ selectedTemplate: template })
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query })
  },

  setSelectedCategory: (categoryId) => {
    set({ selectedCategory: categoryId })
  },

  getFilteredTemplates: () => {
    const { templates, searchQuery, selectedCategory } = get()
    
    return templates.filter((template) => {
      const matchesSearch = !searchQuery || 
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description?.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesCategory = !selectedCategory || 
        template.category_id === selectedCategory
      
      return matchesSearch && matchesCategory
    })
  },
}))