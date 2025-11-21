'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { Product } from '@/lib/types'

export default function ProductDetailPage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [addingToCart, setAddingToCart] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const isAdmin = userProfile?.role === 'admin'

  useEffect(() => {
    if (productId) {
      fetchProduct()
    }
  }, [productId])

  const fetchProduct = async () => {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        sizes:product_sizes(*)
      `)
      .eq('id', productId)
      .single()

    if (data && !error) {
      setProduct(data)
    }
    setLoading(false)
  }

  const handleAddToCart = async () => {
    if (!user || !product || isAdmin) return

    setAddingToCart(true)

    // Check if item already in cart
    const { data: existingItem } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', user.id)
      .eq('product_id', product.id)
      .single()

    if (existingItem) {
      // Update quantity
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id)

      if (!error) {
        alert('Item added to cart!')
      }
    } else {
      // Add new item
      const { error } = await supabase
        .from('cart_items')
        .insert({
          user_id: user.id,
          product_id: product.id,
          quantity: quantity,
        })

      if (!error) {
        alert('Item added to cart!')
      }
    }

    setAddingToCart(false)
  }

  const handleBuyNow = async () => {
    if (!user || !product || isAdmin) return
    router.push(`/checkout?product=${product.id}&quantity=${quantity}`)
  }

  const handleEdit = async () => {
    // Fetch product data and open edit modal in admin dashboard
    if (!product) return
    
    // Store product in sessionStorage to pass to admin page
    sessionStorage.setItem('editProduct', JSON.stringify(product))
    router.push('/admin?edit=' + product.id)
  }

  const handleDeleteClick = () => {
    setShowDeleteModal(true)
    setDeletePassword('')
    setDeleteError('')
  }

  const handleDeleteConfirm = async () => {
    if (!product || !user || !deletePassword) return

    setDeleting(true)
    setDeleteError('')

    // Verify password
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: deletePassword,
    })

    if (signInError) {
      setDeleteError('Incorrect password. Please try again.')
      setDeleting(false)
      return
    }

    // Delete product
    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)

    if (deleteError) {
      setDeleteError('Failed to delete product: ' + deleteError.message)
      setDeleting(false)
    } else {
      alert('Product deleted successfully!')
      router.push('/admin')
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="container mt-4">
          <div className="text-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  if (!product) {
    return (
      <Layout>
        <div className="container mt-4">
          <div className="alert alert-danger">Product not found</div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="container mt-4">
        <button className="btn btn-secondary mb-3" onClick={() => router.back()}>
          ← Back
        </button>
        <div className="row">
          <div className="col-md-6">
            {product.image_url ? (
              <img
                src={product.image_url}
                className="img-fluid rounded"
                alt={product.name}
                style={{ width: '100%', height: '500px', objectFit: 'cover' }}
              />
            ) : (
              <div
                className="bg-secondary d-flex align-items-center justify-content-center text-white rounded"
                style={{ width: '100%', height: '500px' }}
              >
                No Image Available
              </div>
            )}
          </div>
          <div className="col-md-6">
            <h1>{product.name}</h1>
            <p className="text-muted">{product.description || 'No description available'}</p>
            <div className="mb-3">
              <h3 className="text-primary">₱{product.price.toFixed(2)}</h3>
              <div className="mt-2">
                {product.sizes && product.sizes.length > 0 ? (
                  <>
                    <span className={`badge ${product.stock > 0 ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '1rem' }}>
                      {product.stock > 0 ? `In Stock` : 'Out of Stock'}
                    </span>
                    <div className="mt-2">
                      <strong>Available Sizes:</strong>
                      <div className="d-flex flex-wrap gap-2 mt-2">
                        {product.sizes
                          .filter((s: any) => s.stock > 0)
                          .map((size: any) => (
                            <span key={size.id} className="badge bg-primary" style={{ fontSize: '0.9rem', padding: '8px 12px' }}>
                              {size.size} ({size.stock} {size.stock === 1 ? 'item' : 'items'})
                            </span>
                          ))}
                      </div>
                      {product.sizes.filter((s: any) => s.stock > 0).length === 0 && (
                        <span className="text-danger">No sizes available</span>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <span className={`badge ${product.stock > 0 ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '1rem' }}>
                      {product.stock > 0 ? `In Stock` : 'Out of Stock'}
                    </span>
                    {!isAdmin && product.stock > 0 && (
                      <span className="badge bg-info ms-2" style={{ fontSize: '1rem' }}>
                        {product.stock} {product.stock === 1 ? 'item' : 'items'} available
                      </span>
                    )}
                    {isAdmin && (
                      <span className="badge bg-secondary ms-2" style={{ fontSize: '1rem' }}>
                        Stock: {product.stock}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
            
            {!isAdmin && (
              <>
                <div className="mb-3">
                  <label htmlFor="quantity" className="form-label">
                    Quantity
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    id="quantity"
                    min="1"
                    max={product.stock}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    disabled={product.stock === 0}
                    style={{ width: '100px' }}
                  />
                  {product.stock > 0 && (
                    <small className="text-muted d-block mt-1">
                      Available: {product.stock} {product.stock === 1 ? 'item' : 'items'}
                    </small>
                  )}
                </div>
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={handleAddToCart}
                    disabled={product.stock === 0 || addingToCart}
                  >
                    {addingToCart ? 'Adding...' : 'Add to Cart'}
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={handleBuyNow}
                    disabled={product.stock === 0}
                  >
                    Buy Now
                  </button>
                </div>
              </>
            )}

            {isAdmin && (
              <div className="d-flex gap-2">
                <button
                  className="btn btn-primary"
                  onClick={handleEdit}
                >
                  Edit Product
                </button>
                <button
                  className="btn btn-danger"
                  onClick={handleDeleteClick}
                >
                  Delete Product
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirm Delete</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setDeletePassword('')
                    setDeleteError('')
                  }}
                />
              </div>
              <div className="modal-body">
                <p>Are you sure you want to delete <strong>{product?.name}</strong>?</p>
                <p className="text-danger">This action cannot be undone.</p>
                <div className="mb-3">
                  <label htmlFor="deletePassword" className="form-label">
                    Enter your password to confirm:
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    id="deletePassword"
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value)
                      setDeleteError('')
                    }}
                    placeholder="Your password"
                    autoFocus
                  />
                  {deleteError && (
                    <div className="text-danger mt-2">{deleteError}</div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setDeletePassword('')
                    setDeleteError('')
                  }}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteConfirm}
                  disabled={deleting || !deletePassword}
                >
                  {deleting ? 'Deleting...' : 'Delete Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
