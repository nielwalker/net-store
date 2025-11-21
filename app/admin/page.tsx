'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { Product, Order, Notification, OrderItem, ProductSize } from '@/lib/types'

export default function AdminDashboard() {
  const { user, userProfile } = useAuth()
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [showProductModal, setShowProductModal] = useState(false)
  const [showOrdersModal, setShowOrdersModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  
  // Product form fields
  const [productName, setProductName] = useState('')
  const [productDescription, setProductDescription] = useState('')
  const [productPrice, setProductPrice] = useState('')
  const [productImageFile, setProductImageFile] = useState<File | null>(null)
  const [productCategory, setProductCategory] = useState<'shoes' | 'slippers' | 'tshirt' | 'jackets' | 'miscellaneous'>('shoes')
  const [productStock, setProductStock] = useState('')
  const [productSizes, setProductSizes] = useState<Array<{ size: string; stock: string }>>([{ size: '', stock: '' }])
  const [availableSizes] = useState(['XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'])

  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/')
        return
      }
      fetchData()
      
      // Set up real-time subscriptions
      const ordersChannel = supabase
        .channel('admin_orders_changes')
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            fetchOrders()
            fetchNotifications()
          }
        )
        .subscribe()

      const notificationsChannel = supabase
        .channel('admin_notifications_changes')
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
          () => {
            fetchNotifications()
          }
        )
        .subscribe()

      return () => {
        ordersChannel.unsubscribe()
        notificationsChannel.unsubscribe()
      }
    }
  }, [user, userProfile, router])

  useEffect(() => {
    // Check if we need to open edit modal from product page
    if (userProfile?.role === 'admin' && !loading) {
      const urlParams = new URLSearchParams(window.location.search)
      const editProductId = urlParams.get('edit')
      if (editProductId) {
        // Get product from sessionStorage or fetch it
        const storedProduct = sessionStorage.getItem('editProduct')
        if (storedProduct) {
          try {
            const product = JSON.parse(storedProduct)
            if (product.id === editProductId) {
              handleOpenProductModal(product)
              // Clean up
              sessionStorage.removeItem('editProduct')
              // Remove query param from URL
              window.history.replaceState({}, '', '/admin')
            }
          } catch (e) {
            console.error('Error parsing stored product:', e)
          }
        } else {
          // Fetch product if not in sessionStorage
          supabase
            .from('products')
            .select('*')
            .eq('id', editProductId)
            .single()
            .then(({ data, error }) => {
              if (data && !error) {
                handleOpenProductModal(data)
                window.history.replaceState({}, '', '/admin')
              }
            })
        }
      }
    }
  }, [userProfile, loading])

  const fetchData = async () => {
    await Promise.all([
      fetchProducts(),
      fetchOrders(),
      fetchNotifications(),
    ])
    setLoading(false)
  }

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        sizes:product_sizes(*)
      `)
      .order('created_at', { ascending: false })

    if (data && !error) {
      setProducts(data as Product[])
    }
  }

  const fetchOrders = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items:order_items(
          *,
          product:products(*)
        )
      `)
      .order('created_at', { ascending: false })

    if (data && !error) {
      setOrders(data as Order[])
    }
  }

  const fetchNotifications = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .eq('read', false)
      .order('created_at', { ascending: false })
      .limit(10)

    if (data && !error) {
      setNotifications(data)
    }
  }

  const handleOpenProductModal = async (product?: Product) => {
    if (product) {
      setEditingProduct(product)
      setProductName(product.name)
      setProductDescription(product.description || '')
      setProductPrice(product.price.toString())
      setProductImageFile(null)
      setImagePreview(product.image_url)
      setProductCategory(product.category)
      setProductStock(product.stock.toString())
      
      // Fetch sizes for this product
      const { data: sizes } = await supabase
        .from('product_sizes')
        .select('*')
        .eq('product_id', product.id)
        .order('size')
      
      if (sizes && sizes.length > 0) {
        setProductSizes(sizes.map(s => ({ size: s.size, stock: s.stock.toString() })))
      } else {
        setProductSizes([{ size: '', stock: '' }])
      }
    } else {
      setEditingProduct(null)
      setProductName('')
      setProductDescription('')
      setProductPrice('')
      setProductImageFile(null)
      setImagePreview(null)
      setProductCategory('shoes')
      setProductStock('')
      setProductSizes([{ size: '', stock: '' }])
    }
    setShowProductModal(true)
  }

  const addSizeRow = () => {
    setProductSizes([...productSizes, { size: '', stock: '' }])
  }

  const removeSizeRow = (index: number) => {
    setProductSizes(productSizes.filter((_, i) => i !== index))
  }

  const updateSizeRow = (index: number, field: 'size' | 'stock', value: string) => {
    const updated = [...productSizes]
    updated[index] = { ...updated[index], [field]: value }
    setProductSizes(updated)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProductImageFile(file)
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      // Create unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `products/${fileName}`

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        return null
      }

      // Get public URL
      const { data } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath)

      return data.publicUrl
    } catch (error) {
      console.error('Error uploading image:', error)
      return null
    }
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setUploadingImage(true)

    // Check for duplicate product (only when creating new)
    if (!editingProduct) {
      const { data: existing } = await supabase
        .from('products')
        .select('id')
        .eq('name', productName.trim())
        .eq('category', productCategory)
        .single()

      if (existing) {
        alert('A product with this name and category already exists! Please use a different name or category.')
        setUploadingImage(false)
        return
      }
    }

    let imageUrl = editingProduct?.image_url || null

    // Upload new image if file is selected
    if (productImageFile) {
      const uploadedUrl = await uploadImage(productImageFile)
      if (uploadedUrl) {
        imageUrl = uploadedUrl
      } else {
        alert('Failed to upload image. Please try again.')
        setUploadingImage(false)
        return
      }
    }

    // Calculate total stock from sizes
    const totalStock = productSizes
      .filter(s => s.size && s.stock)
      .reduce((sum, s) => sum + (parseInt(s.stock) || 0), 0)

    const productData = {
      name: productName.trim(),
      description: productDescription || null,
      price: parseFloat(productPrice),
      image_url: imageUrl,
      category: productCategory,
      stock: totalStock || parseInt(productStock) || 0,
    }

    if (editingProduct) {
      // Update
      const { error } = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)

      if (!error) {
        // Update sizes
        // Delete existing sizes
        await supabase
          .from('product_sizes')
          .delete()
          .eq('product_id', editingProduct.id)

        // Insert new sizes
        const sizesToInsert = productSizes
          .filter(s => s.size && s.stock)
          .map(s => ({
            product_id: editingProduct.id,
            size: s.size,
            stock: parseInt(s.stock) || 0,
          }))

        if (sizesToInsert.length > 0) {
          await supabase
            .from('product_sizes')
            .insert(sizesToInsert)
        }

        alert('Product updated successfully!')
        setShowProductModal(false)
        fetchProducts()
      } else {
        alert('Error updating product: ' + error.message)
      }
    } else {
      // Create
      const { data: newProduct, error } = await supabase
        .from('products')
        .insert(productData)
        .select()
        .single()

      if (!error && newProduct) {
        // Insert sizes
        const sizesToInsert = productSizes
          .filter(s => s.size && s.stock)
          .map(s => ({
            product_id: newProduct.id,
            size: s.size,
            stock: parseInt(s.stock) || 0,
          }))

        if (sizesToInsert.length > 0) {
          await supabase
            .from('product_sizes')
            .insert(sizesToInsert)
        }

        alert('Product created successfully!')
        setShowProductModal(false)
        fetchProducts()
      } else {
        alert('Error creating product: ' + (error?.message || 'Unknown error'))
      }
    }
    setUploadingImage(false)
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)

    if (!error) {
      alert('Product deleted successfully!')
      fetchProducts()
    }
  }

  const markNotificationAsRead = async (notificationId: string) => {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)

    fetchNotifications()
  }

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    if (!user) return
    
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

    if (!error && order) {
      // Create notification for the user whose order status changed
      await supabase
        .from('notifications')
        .insert({
          user_id: order.user_id,
          order_id: orderId,
          message: `Your order #${orderId.slice(0, 8)} status has been updated to ${newStatus}`,
        })
      fetchOrders()
    }
  }

  if (loading || !userProfile || userProfile.role !== 'admin') {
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
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2>Admin Dashboard</h2>
          <div>
            <button
              className="btn btn-secondary me-2"
              onClick={() => setShowOrdersModal(true)}
            >
              View Order History
            </button>
            <button
              className="btn btn-primary"
              onClick={() => handleOpenProductModal()}
            >
              + Add Product
            </button>
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h5 className="card-title">Total Products</h5>
                <h2>{products.length}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h5 className="card-title">Pending Orders</h5>
                <h2>{orders.filter(o => o.status === 'pending').length}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h5 className="card-title">New Notifications</h5>
                <h2>{notifications.length}</h2>
              </div>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-8">
            <div className="card mb-4">
              <div className="card-header">
                <h5>Products</h5>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id}>
                          <td>
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                                className="rounded"
                              />
                            ) : (
                              <div
                                className="bg-secondary rounded d-flex align-items-center justify-content-center text-white"
                                style={{ width: '50px', height: '50px', fontSize: '12px' }}
                              >
                                No Image
                              </div>
                            )}
                          </td>
                          <td>{product.name}</td>
                          <td>{product.category}</td>
                          <td>₱{product.price.toFixed(2)}</td>
                          <td>{product.stock}</td>
                          <td>
                            <button
                              className="btn btn-sm btn-primary me-2"
                              onClick={() => handleOpenProductModal(product)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDeleteProduct(product.id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card mb-4">
              <div className="card-header">
                <h5>Recent Notifications</h5>
              </div>
              <div className="card-body">
                {notifications.length === 0 ? (
                  <p className="text-muted">No new notifications</p>
                ) : (
                  <div className="list-group">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="list-group-item"
                        onClick={() => {
                          markNotificationAsRead(notification.id)
                          setShowOrdersModal(true)
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <p className="mb-0">{notification.message}</p>
                        <small className="text-muted">
                          {new Date(notification.created_at).toLocaleString()}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Product Modal */}
        {showProductModal && (
          <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    {editingProduct ? 'Edit Product' : 'Add Product'}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowProductModal(false)}
                  />
                </div>
                <form onSubmit={handleSaveProduct}>
                  <div className="modal-body">
                    <div className="mb-3">
                      <label className="form-label">Product Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        value={productDescription}
                        onChange={(e) => setProductDescription(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Price *</label>
                      <input
                        type="number"
                        className="form-control"
                        step="0.01"
                        value={productPrice}
                        onChange={(e) => setProductPrice(e.target.value)}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">
                        Product Image {!editingProduct && '*'}
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={handleImageChange}
                        required={!editingProduct}
                      />
                      {imagePreview && (
                        <div className="mt-2">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover' }}
                            className="img-thumbnail"
                          />
                        </div>
                      )}
                      {editingProduct && !productImageFile && (
                        <small className="text-muted d-block mt-1">
                          Leave empty to keep current image, or select a new image to replace it
                        </small>
                      )}
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-select"
                        value={productCategory}
                        onChange={(e) => setProductCategory(e.target.value as any)}
                        required
                      >
                        <option value="shoes">Shoes</option>
                        <option value="slippers">Slippers</option>
                        <option value="tshirt">T-Shirt</option>
                        <option value="jackets">Jackets</option>
                        <option value="miscellaneous">Miscellaneous</option>
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Sizes & Stock *</label>
                      <small className="text-muted d-block mb-2">
                        Add sizes with stock quantities. Total stock will be calculated automatically.
                      </small>
                      {productSizes.map((sizeRow, index) => (
                        <div key={index} className="d-flex gap-2 mb-2">
                          <select
                            className="form-select"
                            value={sizeRow.size}
                            onChange={(e) => updateSizeRow(index, 'size', e.target.value)}
                            required={index === 0}
                            style={{ flex: '0 0 150px' }}
                          >
                            <option value="">Select Size</option>
                            {availableSizes
                              .filter(s => !productSizes.some((ps, i) => i !== index && ps.size === s))
                              .map(size => (
                                <option key={size} value={size}>{size}</option>
                              ))}
                          </select>
                          <input
                            type="number"
                            className="form-control"
                            placeholder="Stock"
                            value={sizeRow.stock}
                            onChange={(e) => updateSizeRow(index, 'stock', e.target.value)}
                            min="0"
                            required={sizeRow.size ? true : false}
                            style={{ flex: '1' }}
                          />
                          {productSizes.length > 1 && (
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => removeSizeRow(index)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={addSizeRow}
                      >
                        + Add Size
                      </button>
                      {productSizes.filter(s => s.size && s.stock).length > 0 && (
                        <div className="mt-2">
                          <strong>Total Stock: </strong>
                          {productSizes
                            .filter(s => s.size && s.stock)
                            .reduce((sum, s) => sum + (parseInt(s.stock) || 0), 0)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowProductModal(false)}
                      disabled={uploadingImage}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={uploadingImage}>
                      {uploadingImage ? 'Uploading...' : editingProduct ? 'Update' : 'Create'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Order History Modal */}
        {showOrdersModal && (
          <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-xl">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Order History</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowOrdersModal(false)}
                  />
                </div>
                <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                  {orders.length === 0 ? (
                    <p className="text-muted">No orders found.</p>
                  ) : (
                    <div className="list-group">
                      {orders.map((order) => (
                        <div key={order.id} className="list-group-item mb-3">
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <div>
                              <h6>Order #{order.id.slice(0, 8)}</h6>
                              <p className="mb-1">
                                <strong>Customer:</strong> {order.delivery_name}
                              </p>
                              <p className="mb-1">
                                <strong>Date:</strong> {new Date(order.created_at).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-end">
                              <span className={`badge ${
                                order.status === 'pending' ? 'bg-warning' :
                                order.status === 'preparing' ? 'bg-info' :
                                order.status === 'delivering' ? 'bg-primary' :
                                order.status === 'completed' ? 'bg-success' :
                                'bg-danger'
                              }`}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </span>
                              <p className="mt-2 mb-0">
                                <strong>Total: ₱{order.total_amount.toFixed(2)}</strong>
                              </p>
                            </div>
                          </div>
                          <div className="mb-2">
                            <p className="mb-1"><strong>Address:</strong> {order.delivery_address}</p>
                            <p className="mb-1"><strong>Phone:</strong> {order.delivery_phone}</p>
                            <p className="mb-1"><strong>Payment:</strong> {order.payment_method.toUpperCase()}</p>
                          </div>
                          <div className="mb-2">
                            <strong>Items:</strong>
                            <ul className="mb-0">
                              {order.order_items?.map((item: OrderItem) => (
                                <li key={item.id}>
                                  {item.product?.name} x {item.quantity} - ₱{(item.price * item.quantity).toFixed(2)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowOrdersModal(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
