import { Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Customer from './pages/Customer'
import Kitchen from './pages/Kitchen'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Orders from './pages/admin/Orders'
import MenuAdmin from './pages/admin/MenuAdmin'
import TablesAdmin from './pages/admin/TablesAdmin'
import Reports from './pages/admin/Reports'
import Customers from './pages/admin/Customers'
import Suppliers from './pages/admin/Suppliers'
import Inventory from './pages/admin/Inventory'
import Staff from './pages/admin/Staff'
import Invoices from './pages/admin/Invoices'
import Expenses from './pages/admin/Expenses'
import SettingsPage from './pages/admin/SettingsPage'
import DataPage from './pages/admin/DataPage'
import PrintReport from './pages/PrintReport'
import PrintQr from './pages/PrintQr'
import PrintInvoice from './pages/PrintInvoice'
import { Toaster } from './components/ui'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/t/:token" element={<Customer />} />
        <Route path="/kitchen" element={<Kitchen />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="menu" element={<MenuAdmin />} />
          <Route path="tables" element={<TablesAdmin />} />
          <Route path="reports" element={<Reports />} />
          <Route path="customers" element={<Customers />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="staff" element={<Staff />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="data" element={<DataPage />} />
        </Route>
        <Route path="/print/report" element={<PrintReport />} />
        <Route path="/print/qr" element={<PrintQr />} />
        <Route path="/print/invoice/:id" element={<PrintInvoice />} />
        <Route path="*" element={<Landing />} />
      </Routes>
      <Toaster />
    </>
  )
}
