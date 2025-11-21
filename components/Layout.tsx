'use client'

import { useRouter } from 'next/navigation'
import { useAuth } from './AuthProvider'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { CartItem } from '@/lib/types'

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, userProfile, signOut } = useAuth()
  const router = useRouter()
  const [cartCount, setCartCount] = useState(0)
  const [notificationCount, setNotificationCount] = useState(0)

  useEffect(() => {
    if (user) {
      fetchNotificationCount()
      
      // Only fetch cart for non-admin users
      if (userProfile?.role !== 'admin') {
        fetchCartCount()
        
        // Set up real-time subscription for cart
        const cartSubscription = supabase
          .channel('cart_changes')
          .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'cart_items', filter: `user_id=eq.${user.id}` },
            () => {
              fetchCartCount()
            }
          )
          .subscribe()

        // Set up real-time subscription for notifications
        const notificationSubscription = supabase
          .channel('notification_changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
            () => {
              fetchNotificationCount()
            }
          )
          .subscribe()

        return () => {
          cartSubscription.unsubscribe()
          notificationSubscription.unsubscribe()
        }
      } else {
        // Set up real-time subscription for notifications (admin only)
        const notificationSubscription = supabase
          .channel('notification_changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
            () => {
              fetchNotificationCount()
            }
          )
          .subscribe()

        return () => {
          notificationSubscription.unsubscribe()
        }
      }
    }
  }, [user, userProfile])

  const fetchCartCount = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('cart_items')
      .select('id', { count: 'exact' })
      .eq('user_id', user.id)

    if (data && !error) {
      setCartCount(data.length)
    }
  }

  const fetchNotificationCount = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('read', false)

    if (data && !error) {
      setNotificationCount(data.length)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  return (
    <div>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container-fluid">
          <a className="navbar-brand" href="/">
            <strong>Net Store</strong>
          </a>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto">
              {userProfile?.role === 'admin' && (
                <li className="nav-item">
                  <a className="nav-link" href="/admin">
                    Admin Dashboard
                  </a>
                </li>
              )}
              {userProfile?.role !== 'admin' && (
                <li className="nav-item">
                  <a className="nav-link position-relative" href="/cart">
                    Cart
                    {cartCount > 0 && (
                      <span className="cart-badge">{cartCount}</span>
                    )}
                  </a>
                </li>
              )}
              <li className="nav-item">
                <a className="nav-link position-relative" href="/orders">
                  Orders
                </a>
              </li>
              <li className="nav-item">
                <a className="nav-link position-relative" href="/messages">
                  Messages
                  {notificationCount > 0 && (
                    <span className="notification-badge">{notificationCount}</span>
                  )}
                </a>
              </li>
              <li className="nav-item dropdown">
                <a
                  className="nav-link dropdown-toggle"
                  href="#"
                  role="button"
                  data-bs-toggle="dropdown"
                >
                  {userProfile?.full_name || user?.email}
                </a>
                <ul className="dropdown-menu">
                  <li>
                    <a className="dropdown-item" href="/profile">
                      Profile
                    </a>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button className="dropdown-item" onClick={handleSignOut}>
                      Sign Out
                    </button>
                  </li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>
      {children}
    </div>
  )
}

