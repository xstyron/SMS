import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import store from './store';

// Auth
import LoginPage from './pages/auth/LoginPage';
import ChangePasswordPage from './pages/auth/ChangePasswordPage';

// Super Admin
import SuperDashboard from './pages/super/SuperDashboard';
import SocietiesList from './pages/super/SocietiesList';
import AddSociety from './pages/super/AddSociety';
import SocietyDetails from './pages/super/SocietyDetails';

// Society Admin
import SocietyDashboard from './pages/society/SocietyDashboard';
import WingsPage from './pages/society/WingsPage';
import FlatsPage from './pages/society/FlatsPage';
import MembersPage from './pages/society/MembersPage';
import ChargeHeadsPage from './pages/society/ChargeHeadsPage';
import BillingTemplatePage from './pages/society/BillingTemplatePage';
import GenerateBillsPage from './pages/society/GenerateBillsPage';
import BillsListPage from './pages/society/BillsListPage';
import BillDetailPage from './pages/society/BillDetailPage';
import PaymentCollectionPage from './pages/society/PaymentCollectionPage';
import PaymentsListPage from './pages/society/PaymentsListPage';
import ReceiptPage from './pages/society/ReceiptPage';
import LedgerPage from './pages/society/LedgerPage';
import NoticesPage from './pages/society/NoticesPage';
import ReportsPage from './pages/society/ReportsPage';
import PrintDesignerPage from './pages/society/PrintDesignerPage';
import EmailSettingsPage from './pages/society/EmailSettingsPage';
import SocietyProfilePage from './pages/society/SocietyProfilePage';

// Member
import MemberDashboard from './pages/member/MemberDashboard';
import MyBillsPage from './pages/member/MyBillsPage';
import MyLedgerPage from './pages/member/MyLedgerPage';
import MyProfilePage from './pages/member/MyProfilePage';

// Layouts & Guards
import SuperAdminLayout from './layouts/SuperAdminLayout';
import SocietyAdminLayout from './layouts/SocietyAdminLayout';
import MemberLayout from './layouts/MemberLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />

          {/* Super Admin */}
          <Route path="/super" element={<ProtectedRoute roles={['super_admin']}><SuperAdminLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<SuperDashboard />} />
            <Route path="societies" element={<SocietiesList />} />
            <Route path="societies/add" element={<AddSociety />} />
            <Route path="societies/:id" element={<SocietyDetails />} />
          </Route>

          {/* Society Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['society_admin']}><SocietyAdminLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<SocietyDashboard />} />
            <Route path="wings" element={<WingsPage />} />
            <Route path="flats" element={<FlatsPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="charge-heads" element={<ChargeHeadsPage />} />
            <Route path="billing/templates" element={<BillingTemplatePage />} />
            <Route path="billing/generate" element={<GenerateBillsPage />} />
            <Route path="bills" element={<BillsListPage />} />
            <Route path="bills/:id" element={<BillDetailPage />} />
            <Route path="payments/new" element={<PaymentCollectionPage />} />
            <Route path="payments" element={<PaymentsListPage />} />
            <Route path="payments/:id/receipt" element={<ReceiptPage />} />
            <Route path="ledger/:flatId" element={<LedgerPage />} />
            <Route path="notices" element={<NoticesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="print-settings" element={<PrintDesignerPage />} />
            <Route path="email-settings" element={<EmailSettingsPage />} />
            <Route path="profile" element={<SocietyProfilePage />} />
          </Route>

          {/* Member */}
          <Route path="/member" element={<ProtectedRoute roles={['member']}><MemberLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="dashboard" />} />
            <Route path="dashboard" element={<MemberDashboard />} />
            <Route path="bills" element={<MyBillsPage />} />
            <Route path="bills/:id" element={<BillDetailPage />} />
            <Route path="ledger" element={<MyLedgerPage />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="notices" element={<NoticesPage />} />
          </Route>

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
