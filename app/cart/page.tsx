'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { CartItem } from '@/lib/types'

export default function CartPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      fetchCartItems()
    }
  }, [user])

  const fetchCartItems = async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        *,
        product:products(*)
      `)
      .eq('user_id', user.id)

    if (data && !error) {
      setCartItems(data as CartItem[])
    }
    setLoading(false)
  }

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return

    setUpdating(itemId)
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: newQuantity })
      .eq('id', itemId)

    if (!error) {
      fetchCartItems()
    }
    setUpdating(null)
  }

  const removeItem = async (itemId: string) => {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)

    if (!error) {
      fetchCartItems()
    }
  }

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.product?.price || 0) * item.quantity
    }, 0)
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

  return (
    <Layout>
      <div className="container mt-4">
        <h2 className="mb-4">Shopping Cart</h2>
        {cartItems.length === 0 ? (
          <div className="alert alert-info">
            Your cart is empty. <a href="/">Continue shopping</a>
          </div>
        ) : (
          <>
            <div className="row">
              <div className="col-md-8">
                {cartItems.map((item) => (
                  <div key={item.id} className="card mb-3">
                    <div className="card-body">
                      <div className="row align-items-center">
                        <div className="col-md-3">
                          {item.product?.image_url ? (
                            <img
                              src={item.product.image_url}
                              className="img-fluid rounded"
                              alt={item.product.name}
                              style={{ height: '100px', objectFit: 'cover', width: '100%' }}
                            />
                          ) : (
                            <div
                              className="bg-secondary d-flex align-items-center justify-content-center text-white rounded"
                              style={{ height: '100px' }}
                            >
                              No Image
                            </div>
                          )}
                        </div>
                        <div className="col-md-5">
                          <h5>{item.product?.name}</h5>
                          <p className="text-muted mb-0">₱{item.product?.price.toFixed(2)}</p>
                        </div>
                        <div className="col-md-2">
                          <div className="input-group">
                            <button
                              className="btn btn-outline-secondary"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={updating === item.id || item.quantity <= 1}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              className="form-control text-center"
                              value={item.quantity}
                              readOnly
                              style={{ maxWidth: '60px' }}
                            />
                            <button
                              className="btn btn-outline-secondary"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={updating === item.id || (item.product?.stock || 0) < item.quantity + 1}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="col-md-2 text-end">
                          <p className="h5 mb-2">₱{((item.product?.price || 0) * item.quantity).toFixed(2)}</p>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => removeItem(item.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="col-md-4">
                <div className="card">
                  <div className="card-body">
                    <h5 className="card-title">Order Summary</h5>
                    <div className="d-flex justify-content-between mb-3">
                      <span>Subtotal:</span>
                      <span>₱{calculateTotal().toFixed(2)}</span>
                    </div>
                    <hr />
                    <div className="d-flex justify-content-between mb-3">
                      <strong>Total:</strong>
                      <strong>₱{calculateTotal().toFixed(2)}</strong>
                    </div>
                    <button
                      className="btn btn-primary w-100"
                      onClick={() => router.push('/checkout')}
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}

