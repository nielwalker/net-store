'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { CartItem, Product } from '@/lib/types'

function CheckoutContent() {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  
  // Form fields
  const [deliveryName, setDeliveryName] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryPhone, setDeliveryPhone] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash'>('cash')

  useEffect(() => {
    if (user) {
      const productId = searchParams.get('product')
      const quantity = searchParams.get('quantity')
      
      if (productId && quantity) {
        // Direct buy from product page
        fetchProductAndSetCart(productId, parseInt(quantity))
      } else {
        // Checkout from cart
        fetchCartItems()
      }
    }
  }, [user, searchParams])

  const fetchProductAndSetCart = async (productId: string, quantity: number) => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single()

    if (data) {
      setCartItems([{
        id: 'temp',
        user_id: user!.id,
        product_id: productId,
        quantity: quantity,
        created_at: new Date().toISOString(),
        product: data as Product,
      }])
    }
    setLoading(false)
  }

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

  const validatePhone = (phone: string): boolean => {
    // Must start with 09 and be exactly 11 digits
    const phoneRegex = /^09\d{9}$/
    return phoneRegex.test(phone)
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Only allow digits
    const digitsOnly = value.replace(/\D/g, '')
    
    // Limit to 11 digits
    const limited = digitsOnly.slice(0, 11)
    
    setDeliveryPhone(limited)
    
    // Validate if user has entered something
    if (limited.length > 0) {
      if (!limited.startsWith('09')) {
        setPhoneError('Phone number must start with 09')
      } else if (limited.length < 11) {
        setPhoneError('Phone number must be exactly 11 digits')
      } else {
        setPhoneError('')
      }
    } else {
      setPhoneError('')
    }
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || cartItems.length === 0) return

    // Validate phone number
    if (!validatePhone(deliveryPhone)) {
      setPhoneError('Phone number must start with 09 and be exactly 11 digits')
      return
    }

    setProcessing(true)

    const totalAmount = cartItems.reduce((total, item) => {
      return total + (item.product?.price || 0) * item.quantity
    }, 0)

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        total_amount: totalAmount,
        delivery_name: deliveryName,
        delivery_address: deliveryAddress,
        delivery_phone: deliveryPhone,
        payment_method: paymentMethod,
      })
      .select()
      .single()

    if (orderError || !order) {
      alert('Error creating order: ' + orderError?.message)
      setProcessing(false)
      return
    }

    // Create order items
    const orderItems = cartItems.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.product?.price || 0,
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      alert('Error creating order items: ' + itemsError.message)
      setProcessing(false)
      return
    }

    // Clear cart if checking out from cart
    if (!searchParams.get('product')) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
    }

    alert('Order placed successfully! The admin will be notified.')
    router.push('/orders')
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
        <h2 className="mb-4">Checkout</h2>
        <form onSubmit={handleCheckout}>
          <div className="row">
            <div className="col-md-8">
              <div className="card mb-4">
                <div className="card-header">
                  <h5>Delivery Information</h5>
                </div>
                <div className="card-body">
                  <div className="mb-3">
                    <label htmlFor="deliveryName" className="form-label">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="deliveryName"
                      value={deliveryName}
                      onChange={(e) => setDeliveryName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="deliveryAddress" className="form-label">
                      Delivery Address *
                    </label>
                    <textarea
                      className="form-control"
                      id="deliveryAddress"
                      rows={3}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="deliveryPhone" className="form-label">
                      Phone Number * (Must start with 09, 11 digits)
                    </label>
                    <input
                      type="tel"
                      className={`form-control ${phoneError ? 'is-invalid' : ''}`}
                      id="deliveryPhone"
                      value={deliveryPhone}
                      onChange={handlePhoneChange}
                      placeholder="09123456789"
                      maxLength={11}
                      required
                    />
                    {phoneError && (
                      <div className="invalid-feedback d-block">
                        {phoneError}
                      </div>
                    )}
                    {!phoneError && deliveryPhone.length > 0 && deliveryPhone.length < 11 && (
                      <small className="text-muted">
                        {11 - deliveryPhone.length} more digit{11 - deliveryPhone.length !== 1 ? 's' : ''} needed
                      </small>
                    )}
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h5>Payment Method</h5>
                </div>
                <div className="card-body">
                  <div className="form-check mb-2">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="paymentMethod"
                      id="cash"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={(e) => setPaymentMethod(e.target.value as 'cash')}
                    />
                    <label className="form-check-label" htmlFor="cash">
                      Cash on Delivery
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="paymentMethod"
                      id="gcash"
                      value="gcash"
                      checked={paymentMethod === 'gcash'}
                      onChange={(e) => setPaymentMethod(e.target.value as 'gcash')}
                    />
                    <label className="form-check-label" htmlFor="gcash">
                      GCash
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="card">
                <div className="card-header">
                  <h5>Order Summary</h5>
                </div>
                <div className="card-body">
                  {cartItems.map((item) => (
                    <div key={item.id} className="d-flex justify-content-between mb-2">
                      <span>
                        {item.product?.name} x {item.quantity}
                      </span>
                      <span>₱{((item.product?.price || 0) * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <hr />
                  <div className="d-flex justify-content-between mb-3">
                    <strong>Total:</strong>
                    <strong>₱{calculateTotal().toFixed(2)}</strong>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={processing || cartItems.length === 0}
                  >
                    {processing ? 'Processing...' : 'Place Order'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <Layout>
        <div className="container mt-4">
          <div className="text-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </Layout>
    }>
      <CheckoutContent />
    </Suspense>
  )
}
