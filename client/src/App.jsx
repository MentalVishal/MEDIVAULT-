import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Loading } from "./components/ui";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import { Login, Register } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Family from "./pages/Family";
import Records from "./pages/Records";
import Medicines from "./pages/Medicines";
import Appointments from "./pages/Appointments";
import Emergency from "./pages/Emergency";
import Notifications from "./pages/Notifications";
import {
  AdminOverview,
  AdminUsers,
  AdminUploads,
  AdminMessages,
} from "./pages/Admin";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? children : <Navigate to="/login" replace />;
}

const Home = () => {
  const { user } = useAuth();
  return user.role === "admin" ? (
    <Navigate to="/app/admin" replace />
  ) : (
    <Dashboard />
  );
};

const UserOnly = ({ children }) => {
  const { user } = useAuth();
  return user.role === "admin" ? (
    <Navigate to="/app/admin" replace />
  ) : (
    children
  );
};

const AdminOnly = ({ children }) => {
  const { user } = useAuth();
  return user.role === "admin" ? children : <Navigate to="/app" replace />;
};

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/app"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Home />} />
        <Route
          path="admin"
          element={
            <AdminOnly>
              <AdminOverview />
            </AdminOnly>
          }
        />
        <Route
          path="admin/users"
          element={
            <AdminOnly>
              <AdminUsers />
            </AdminOnly>
          }
        />
        <Route
          path="admin/uploads"
          element={
            <AdminOnly>
              <AdminUploads />
            </AdminOnly>
          }
        />
        <Route
          path="admin/messages"
          element={
            <AdminOnly>
              <AdminMessages />
            </AdminOnly>
          }
        />
        <Route
          path="family"
          element={
            <UserOnly>
              <Family />
            </UserOnly>
          }
        />
        <Route
          path="records"
          element={
            <UserOnly>
              <Records />
            </UserOnly>
          }
        />
        <Route
          path="medicines"
          element={
            <UserOnly>
              <Medicines />
            </UserOnly>
          }
        />
        <Route
          path="appointments"
          element={
            <UserOnly>
              <Appointments />
            </UserOnly>
          }
        />
        <Route
          path="emergency"
          element={
            <UserOnly>
              <Emergency />
            </UserOnly>
          }
        />
        <Route
          path="notifications"
          element={
            <UserOnly>
              <Notifications />
            </UserOnly>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
