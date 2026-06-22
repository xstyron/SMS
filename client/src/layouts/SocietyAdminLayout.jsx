import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import {
  LayoutDashboard, Home, Users, CreditCard, FileText, Receipt, BookOpen,
  Megaphone, BarChart3, LogOut, Menu, X, Building2, Bell, ChevronDown, Layers, Settings
} from 'lucide-react';

const navItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/wings', icon: Home, label: 'Wings / Blocks' },
  { to: '/admin/flats', icon: Building2, label: 'Flats / Units' },
  { to: '/admin/members', icon: Users, label: 'Members' },
  { to: '/admin/charge-heads', icon: Layers, label: 'Charge Heads' },
  { to: '/admin/billing/templates', icon: FileText, label: 'Billing Templates' },
  { to: '/admin/billing/generate', icon: CreditCard, label: 'Generate Bills' },
  { to: '/admin/bills', icon: FileText, label: 'Bills' },
  { to: '/admin/payments/new', icon: CreditCard, label: 'Record Payment' },
  { to: '/admin/payments', icon: Receipt, label: 'Receipts' },
  { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
  { to: '/admin/notices', icon: Megaphone, label: 'Notices' },
  { to: '/admin/print-settings', icon: FileText, label: 'Print Settings' },
  { to: '/admin/email-settings', icon: Megaphone, label: 'Email Config' },
  { to: '/admin/profile', icon: Settings, label: 'Society Profile' },
];

export default function SocietyAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo Area */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-indigo-500/10 flex-shrink-0 bg-slate-900/50">
        <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm shadow-indigo-500/20">
          <Building2 size={18} className="text-white" />
        </div>
        {sidebarOpen && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate tracking-wide" title={user?.society?.name || 'Society Portal'}>
              {user?.society?.name || 'Society Portal'}
            </p>
            <p className="text-xs text-indigo-300/80 uppercase tracking-wider font-semibold mt-0.5">Admin Panel</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto px-3 custom-scrollbar">
        <p className={`text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-3 ${!sidebarOpen && 'hidden'}`}>
          Main Menu
        </p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to} to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-indigo-600/10 text-indigo-400' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
            title={!sidebarOpen ? label : undefined}
          >
            <Icon size={18} className={`flex-shrink-0 ${sidebarOpen ? '' : 'mx-auto'}`} />
            {sidebarOpen && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User Profile Footer */}
      <div className="border-t border-slate-800 p-4 bg-slate-900/50 flex-shrink-0">
        {sidebarOpen ? (
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-200 truncate pr-2" title={user?.name}>{user?.name}</p>
              <p className="text-xs text-slate-500">Society Admin</p>
            </div>
            <button 
              onClick={handleLogout} 
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button onClick={handleLogout} className="flex justify-center w-full p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors">
            <LogOut size={18} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F4F5F7] overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex flex-col bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out z-30 shadow-2xl ${sidebarOpen ? 'w-64' : 'w-20'} flex-shrink-0`}>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[80vw] h-full bg-slate-900 text-slate-300 flex flex-col shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="bg-white h-16 border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-20 shadow-sm flex-shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { setSidebarOpen(!sidebarOpen); setMobileOpen(!mobileOpen); }}
              className="p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <Menu size={22} className="md:hidden" />
              <Menu size={20} className="hidden md:block" />
            </button>
            <div className="hidden sm:flex flex-col">
              <span className="text-lg font-bold text-slate-800 leading-tight truncate max-w-md">
                {user?.society?.name || 'Society Management'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex items-center">
              <button className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors relative">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
              </button>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
            <div className="flex items-center gap-2.5 py-1 px-1 rounded-full cursor-pointer hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm border border-indigo-200">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div className="hidden md:block pr-2">
                <p className="text-sm font-semibold text-slate-700 leading-none">{user?.name}</p>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-wide">Admin</p>
              </div>
              <ChevronDown size={14} className="text-slate-400 hidden md:block mr-1" />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 scroll-smooth">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
