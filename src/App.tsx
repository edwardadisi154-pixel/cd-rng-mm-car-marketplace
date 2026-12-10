import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { AuthProvider, useAuth } from "./lib/auth";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import Home from "./pages/Home";
import CarList from "./pages/CarList";
import SaleDetail from "./pages/SaleDetail";
import HireDetail from "./pages/HireDetail";
import Sourcing from "./pages/Sourcing";
import SourcingForm from "./pages/SourcingForm";
import SourcingDetail from "./pages/SourcingDetail";
import Account from "./pages/Account";
import SignIn from "./pages/SignIn";
import NotFound from "./pages/NotFound";

const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCars = lazy(() => import("./pages/admin/AdminCars"));
const AdminCarForm = lazy(() => import("./pages/admin/AdminCarForm"));
const AdminEnquiries = lazy(() => import("./pages/admin/AdminEnquiries"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings"));
const AdminSourcing = lazy(() => import("./pages/admin/AdminSourcing"));
const AdminSourcingDetail = lazy(() => import("./pages/admin/AdminSourcingDetail"));
const AdminGuidance = lazy(() => import("./pages/admin/AdminGuidance"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!session) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="buy" element={<CarList type="sale" />} />
            <Route path="buy/:id" element={<SaleDetail />} />
            <Route path="hire" element={<CarList type="hire" />} />
            <Route path="hire/:id" element={<HireDetail />} />
            <Route path="sourcing" element={<Sourcing />} />
            <Route path="sourcing/new" element={<RequireAuth><SourcingForm /></RequireAuth>} />
            <Route path="sourcing/:id/edit" element={<RequireAuth><SourcingForm /></RequireAuth>} />
            <Route path="sourcing/:id" element={<RequireAuth><SourcingDetail /></RequireAuth>} />
            <Route path="account" element={<RequireAuth><Account /></RequireAuth>} />
            <Route path="signin" element={<SignIn />} />

            <Route path="admin" element={<RequireAuth admin><Suspense fallback={<Spinner />}><AdminLayout /></Suspense></RequireAuth>}>
              <Route index element={<AdminDashboard />} />
              <Route path="cars" element={<AdminCars />} />
              <Route path="cars/new" element={<AdminCarForm />} />
              <Route path="cars/:id" element={<AdminCarForm />} />
              <Route path="enquiries" element={<AdminEnquiries />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="sourcing" element={<AdminSourcing />} />
              <Route path="sourcing/:id" element={<AdminSourcingDetail />} />
              <Route path="guidance" element={<AdminGuidance />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
