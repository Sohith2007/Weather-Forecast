import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import Registration from './pages/Registration';
import WeatherDashboard from './pages/WeatherDashboard';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/weather" replace />;
  }

  return children;
}

function RootRedirect() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return null;
  }

  return <Navigate to={isAuthenticated ? '/weather' : '/login'} replace />;
}

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={(
          <PublicRoute>
            <Login />
          </PublicRoute>
        )}
      />
      <Route
        path="/register"
        element={(
          <PublicRoute>
            <Registration />
          </PublicRoute>
        )}
      />
      <Route
        path="/weather"
        element={(
          <ProtectedRoute>
            <WeatherDashboard />
          </ProtectedRoute>
        )}
      />
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default App;
