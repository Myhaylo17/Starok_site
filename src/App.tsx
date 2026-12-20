import { MotionConfig } from 'framer-motion'
import { Header } from './components/Header'
import { Hero } from './sections/Hero'
import { Catalog } from './sections/Catalog'
import { HowToOrder } from './sections/HowToOrder'
import { Wholesale } from './sections/Wholesale'
import { Delivery } from './sections/Delivery'
import { Footer } from './sections/Footer'
import { CartDrawer } from './components/CartDrawer'
import { MobileCartBar } from './components/MobileCartBar'
import { QuickView } from './components/QuickView'
import { Checkout } from './components/Checkout'
import { Toaster } from './components/Toaster'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a href="#catalog" className="sr-only rounded-ctl bg-mustard px-4 py-2 font-semibold text-oxide focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]">
        Перейти до каталогу
      </a>
      <Header />
      <main>
        <Hero />
        <Catalog />
        <HowToOrder />
        <Wholesale />
        <Delivery />
      </main>
      <Footer />
      <MobileCartBar />
      <CartDrawer />
      <QuickView />
      <Checkout />
      <Toaster />
    </MotionConfig>
  )
}
