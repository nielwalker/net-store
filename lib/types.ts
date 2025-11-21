export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'user' | 'admin'
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  category: 'shoes' | 'slippers' | 'tshirt' | 'jackets' | 'miscellaneous'
  stock: number
  created_at: string
  updated_at: string
  sizes?: ProductSize[]
}

export interface ProductSize {
  id: string
  product_id: string
  size: string
  stock: number
  created_at: string
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  quantity: number
  created_at: string
  product?: Product
}

export interface Order {
  id: string
  user_id: string
  total_amount: number
  delivery_name: string
  delivery_address: string
  delivery_phone: string
  payment_method: 'cash' | 'gcash'
  status: 'pending' | 'preparing' | 'delivering' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  created_at: string
  product?: Product
}

export interface Notification {
  id: string
  user_id: string
  order_id: string | null
  message: string
  read: boolean
  created_at: string
}

export interface Message {
  id: string
  sender_id: string
  receiver_id: string
  message: string
  read: boolean
  created_at: string
  sender?: UserProfile
  receiver?: UserProfile
}

