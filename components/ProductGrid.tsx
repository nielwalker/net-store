'use client'

import { useRouter } from 'next/navigation'
import { Product } from '@/lib/types'
import Image from 'next/image'

interface ProductGridProps {
  products: Product[]
}

export default function ProductGrid({ products }: ProductGridProps) {
  const router = useRouter()

  if (products.length === 0) {
    return (
      <div className="alert alert-info">
        No products found in this category.
      </div>
    )
  }

  return (
    <div className="row">
      {products.map((product) => (
        <div key={product.id} className="col-md-4 mb-4">
          <div className="card product-card">
            {product.image_url ? (
              <img
                src={product.image_url}
                className="card-img-top product-image"
                alt={product.name}
                style={{ height: '200px', objectFit: 'cover' }}
              />
            ) : (
              <div
                className="card-img-top product-image bg-secondary d-flex align-items-center justify-content-center text-white"
                style={{ height: '200px' }}
              >
                No Image
              </div>
            )}
            <div className="card-body">
              <h5 className="card-title">{product.name}</h5>
              <p className="card-text text-muted">
                {product.description || 'No description available'}
              </p>
              <div className="d-flex justify-content-between align-items-center">
                <span className="h5 text-primary mb-0">₱{product.price.toFixed(2)}</span>
                <span className={`badge ${product.stock > 0 ? 'bg-success' : 'bg-danger'}`}>
                  {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
              <button
                className="btn btn-primary w-100 mt-3"
                onClick={() => router.push(`/products/${product.id}`)}
                disabled={product.stock === 0}
              >
                View Details
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

