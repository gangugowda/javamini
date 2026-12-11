import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import Dashboard from './pages/Dashboard'
import Contacts from './pages/Contacts'
import AddContact from './pages/AddContact'
import EditContact from './pages/EditContact'
import ContactDetails from './pages/ContactDetails'
import SearchContacts from './pages/SearchContacts'
import Categories from './pages/Categories'
import RecentlyAdded from './pages/RecentlyAdded'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="contacts/new" element={<AddContact />} />
        <Route path="contacts/:id" element={<ContactDetails />} />
        <Route path="contacts/:id/edit" element={<EditContact />} />
        <Route path="search" element={<SearchContacts />} />
        <Route path="categories" element={<Categories />} />
        <Route path="recently-added" element={<RecentlyAdded />} />
        <Route path="settings" element={<Settings />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
