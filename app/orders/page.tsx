'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { Order } from '@/lib/types'

export default function OrdersPage() {
  const { user, userProfile } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && userProfile) {
      fetchOrders()
      
      // Set up real-time subscription for orders
      let filter = ''
      if (userProfile.role !== 'admin') {
        filter = `user_id=eq.${user.id}`
      }
      
      const ordersChannel = supabase
        .channel('orders_changes')
        .on('postgres_changes',
          { 
            event: '*', 
            schema: 'public', 
            table: 'orders',
            ...(filter ? { filter } : {})
          },
          () => {
            fetchOrders()
          }
        )
        .subscribe()

      return () => {
        ordersChannel.unsubscribe()
      }
    }
  }, [user, userProfile])

  const fetchOrders = async () => {
    if (!user || !userProfile) return

    let query = supabase
      .from('orders')
      .select(`
        *,
        order_items:order_items(
          *,
          product:products(*)
        )
      `)
      .order('created_at', { ascending: false })

    // If not admin, only show user's own orders
    if (userProfile.role !== 'admin') {
      query = query.eq('user_id', user.id)
    }
    // If admin, show all orders (no filter)

    const { data, error } = await query

    if (error) {
      console.error('Error fetching orders:', error)
    }

    if (data) {
      setOrders(data as Order[])
    }
    setLoading(false)
  }

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    if (!user || !userProfile) return
    
    // Get the order to find the user_id
    const { data: order } = await supabase
      .from('orders')
      .select('user_id, id')
      .eq('id', orderId)
      .single()

    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)

    if (!error && order && userProfile.role === 'admin') {
      // Create notification for the user whose order status changed
      await supabase
        .from('notifications')
        .insert({
          user_id: order.user_id,
          order_id: orderId,
          message: `Your order #${orderId.slice(0, 8)} status has been updated to ${newStatus}`,
        })
      fetchOrders()
    } else if (!error) {
      fetchOrders()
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

  return (
    <Layout>
      <div className="container mt-4">
        <h2 className="mb-4">{userProfile?.role === 'admin' ? 'All Orders' : 'My Orders'}</h2>
        {orders.length === 0 ? (
          <div className="alert alert-info">No orders found.</div>
        ) : (
          <div className="row">
            {orders.map((order) => (
              <div key={order.id} className="col-md-12 mb-4">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <div>
                      <strong>Order #{order.id.slice(0, 8)}</strong>
                      <span className={`badge ms-2 ${
                        order.status === 'pending' ? 'bg-warning' :
                        order.status === 'preparing' ? 'bg-info' :
                        order.status === 'delivering' ? 'bg-primary' :
                        order.status === 'completed' ? 'bg-success' :
                        'bg-danger'
                      }`}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>
                    <div>
                      <strong>₱{order.total_amount.toFixed(2)}</strong>
                    </div>
                  </div>
                  <div className="card-body">
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <p><strong>Delivery Name:</strong> {order.delivery_name}</p>
                        <p><strong>Address:</strong> {order.delivery_address}</p>
                        <p><strong>Phone:</strong> {order.delivery_phone}</p>
                      </div>
                      <div className="col-md-6">
                        <p><strong>Payment Method:</strong> {order.payment_method.toUpperCase()}</p>
                        <p><strong>Order Date:</strong> {new Date(order.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <hr />
                    <h6>Order Items:</h6>
                    <ul className="list-group mb-3">
                      {order.order_items?.map((item) => (
                        <li key={item.id} className="list-group-item d-flex justify-content-between">
                          <span>
                            {item.product?.name} x {item.quantity}
                          </span>
                          <span>₱{(item.price * item.quantity).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                    {userProfile?.role === 'admin' && (
                      <div className="mt-3">
                        <label className="form-label">Update Status:</label>
                        <div className="d-flex gap-2 align-items-end">
                          <select
                            className="form-select"
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                          >
                            <option value="pending">Pending</option>
                            <option value="preparing">Preparing</option>
                            <option value="delivering">Delivering</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          {order.status !== 'completed' && (
                            <button
                              className="btn btn-success"
                              onClick={() => updateOrderStatus(order.id, 'completed')}
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}

