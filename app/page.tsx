'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import ProductGrid from '@/components/ProductGrid'
import { supabase } from '@/lib/supabase'
import { Product } from '@/lib/types'

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [loadingProducts, setLoadingProducts] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      fetchProducts()
      
      // Set up real-time subscription for products
      const productsChannel = supabase
        .channel('products_changes')
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'products' },
          () => {
            fetchProducts()
          }
        )
        .subscribe()

      return () => {
        productsChannel.unsubscribe()
      }
    }
  }, [user, selectedCategory])

  const fetchProducts = async () => {
    setLoadingProducts(true)
    let query = supabase
      .from('products')
      .select(`
        *,
        sizes:product_sizes(*)
      `)
      .order('created_at', { ascending: false })

    if (selectedCategory !== 'all') {
      query = query.eq('category', selectedCategory)
    }

    const { data, error } = await query

    if (data && !error) {
      setProducts(data)
    }
    setLoadingProducts(false)
  }

  if (loading || !user) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <Layout>
      <div className="row">
        <div className="col-md-3">
          <div className="sidebar">
            <h4 className="mb-4">Net Store</h4>
            <nav className="nav flex-column">
              <button
                className={`nav-link ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                All Products
              </button>
              <button
                className={`nav-link ${selectedCategory === 'shoes' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('shoes')}
              >
                Shoes
              </button>
              <button
                className={`nav-link ${selectedCategory === 'slippers' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('slippers')}
              >
                Slippers
              </button>
              <button
                className={`nav-link ${selectedCategory === 'tshirt' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('tshirt')}
              >
                T-Shirts
              </button>
              <button
                className={`nav-link ${selectedCategory === 'jackets' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('jackets')}
              >
                Jackets
              </button>
              <button
                className={`nav-link ${selectedCategory === 'miscellaneous' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('miscellaneous')}
              >
                Miscellaneous
              </button>
            </nav>
          </div>
        </div>
        <div className="col-md-9">
          <div className="main-content">
            <h2 className="mb-4">
              {selectedCategory === 'all' ? 'All Products' : selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)}
            </h2>
            {loadingProducts ? (
              <div className="text-center">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Loading products...</span>
                </div>
              </div>
            ) : (
              <ProductGrid products={products} />
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

