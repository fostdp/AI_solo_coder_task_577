import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import BookDetail from './pages/BookDetail';
import PublishBook from './pages/PublishBook';
import Profile from './pages/Profile';
import { useAuthStore } from './store/authStore';
import { useCurrentUser } from './hooks/useApi';

export default function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // 使用 React Query 自动获取用户信息
  useCurrentUser();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/publish" element={<PublishBook />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </div>
    </Router>
  );
}
