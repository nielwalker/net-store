import type { Metadata } from 'next'
import 'bootstrap/dist/css/bootstrap.min.css'
import './globals.css'
import { AuthProvider } from '@/components/AuthProvider'
import BootstrapClient from '@/components/BootstrapClient'

export const metadata: Metadata = {
  title: 'Net Store - Online Store',
  description: 'Your one-stop shop for shoes, slippers, t-shirts, jackets, and more',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
        <BootstrapClient />
      </body>
    </html>
  )
}

