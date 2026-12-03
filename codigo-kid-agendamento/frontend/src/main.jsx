import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/theme.scss';
import { AuthProvider } from './lib/auth.jsx';
import { ToastProvider } from './components/Toasts.jsx';
import PublicLayout from './pages/site/PublicLayout.jsx';
import Home from './pages/site/Home.jsx';
import CourseDetail from './pages/site/CourseDetail.jsx';
import Booking from './pages/site/Booking.jsx';
import NotFound from './pages/site/NotFound.jsx';
import Loading from './components/Loading.jsx';

// O painel administrativo só é baixado por quem acessa /admin
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const Login = lazy(() => import('./pages/admin/Login.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Bookings = lazy(() => import('./pages/admin/Bookings.jsx'));
const Schedules = lazy(() => import('./pages/admin/Schedules.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<Home />} />
              <Route path="cursos/:slug" element={<CourseDetail />} />
              <Route path="agendar" element={<Booking />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="admin/login" element={<Login />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="agendamentos" element={<Bookings />} />
              <Route path="horarios" element={<Schedules />} />
            </Route>
          </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
