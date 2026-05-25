import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Book, User, Mail, MapPin, Phone, AlertCircle, ArrowLeft, Check, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { Book as BookType, Exchange } from '../../shared/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const statusLabels: Record<string, string> = {
  available: '可交换',
  exchanging: '交换中',
  exchanged: '已交换',
};

const statusColors: Record<string, string> = {
  available: 'bg-green-100 text-green-800',
  exchanging: 'bg-yellow-100 text-yellow-800',
  exchanged: 'bg-gray-100 text-gray-800',
};

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useAuthStore();
  const [book, setBook] = useState<BookType | null>(null);
  const [myBooks, setMyBooks] = useState<BookType[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [exchangeLoading, setExchangeLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchBook();
    if (isAuthenticated) {
      fetchMyBooks();
    }
  }, [id, isAuthenticated]);

  const fetchBook = async () => {
    try {
      const response = await fetch(`${API_URL}/api/books/${id}`);
      const data = await response.json();
      if (data.success) {
        setBook(data.data);
      }
    } catch (error) {
      console.error('获取图书详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBooks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/books/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setMyBooks(data.data.filter((b: BookType) => b.status === 'available'));
      }
    } catch (error) {
      console.error('获取我的图书失败:', error);
    }
  };

  const handleExchange = async () => {
    if (!selectedBookId) {
      setError('请选择您要交换的图书');
      return;
    }

    setExchangeLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/api/exchanges`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          requesterBookId: selectedBookId,
          responderBookId: book?.id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('交换请求已发送！等待对方确认。');
      } else {
        setError(data.error || '发送交换请求失败');
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setExchangeLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">图书不存在</h3>
          <button
            onClick={() => navigate('/')}
            className="text-amber-600 hover:underline"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user && user.id === book.user.id;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-gray-600 hover:text-amber-600 mb-6 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>返回</span>
        </button>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="md:flex">
            {/* 图书封面 */}
            <div className="md:w-1/3 bg-gradient-to-br from-amber-100 to-orange-100 p-8 flex items-center justify-center">
              {book.cover ? (
                <img
                  src={book.cover}
                  alt={book.title}
                  className="w-full max-w-xs rounded-lg shadow-lg"
                />
              ) : (
                <div className="w-full max-w-xs h-64 bg-white rounded-lg shadow-lg flex items-center justify-center">
                  <Book className="h-20 w-20 text-amber-300" />
                </div>
              )}
            </div>

            {/* 图书信息 */}
            <div className="md:w-2/3 p-8">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">{book.title}</h1>
                  <p className="text-lg text-gray-600">作者：{book.author}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[book.status]}`}>
                  {statusLabels[book.status]}
                </span>
              </div>

              {book.category && (
                <span className="inline-block px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-sm mb-4">
                  {book.category}
                </span>
              )}

              {book.isbn && (
                <p className="text-sm text-gray-500 mb-4">ISBN: {book.isbn}</p>
              )}

              {book.description && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-700 mb-2">图书简介</h3>
                  <p className="text-gray-600 leading-relaxed">{book.description}</p>
                </div>
              )}

              {/* 拥有者信息 */}
              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-700 mb-3">拥有者信息</h3>
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-amber-200 rounded-full flex items-center justify-center">
                    <span className="text-lg font-semibold text-amber-700">
                      {book.user.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{book.user.username}</p>
                    <p className="text-sm text-gray-500">{book.user.email}</p>
                  </div>
                </div>
              </div>

              {/* 交换功能 */}
              {!isOwner && isAuthenticated && book.status === 'available' && (
                <div className="border-t mt-6 pt-6">
                  <h3 className="font-semibold text-gray-700 mb-4">发起交换请求</h3>
                  
                  {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                      <span className="text-sm text-red-600">{error}</span>
                    </div>
                  )}
                  
                  {success && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-2">
                      <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-green-600">{success}</span>
                    </div>
                  )}

                  {myBooks.length === 0 ? (
                    <p className="text-gray-500">
                      您还没有可交换的图书，请先
                      <button
                        onClick={() => navigate('/publish')}
                        className="text-amber-600 hover:underline mx-1"
                      >
                        发布
                      </button>
                      一本图书。
                    </p>
                  ) : (
                    <>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          选择您要交换的图书：
                        </label>
                        <select
                          value={selectedBookId || ''}
                          onChange={(e) => setSelectedBookId(Number(e.target.value) || null)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        >
                          <option value="">请选择图书</option>
                          {myBooks.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.title} - {b.author}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        onClick={handleExchange}
                        disabled={exchangeLoading}
                        className="w-full py-3 bg-amber-600 text-white rounded-xl font-medium hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {exchangeLoading ? '发送中...' : '发起交换请求'}
                      </button>
                    </>
                  )}
                </div>
              )}

              {!isAuthenticated && book.status === 'available' && (
                <div className="border-t mt-6 pt-6">
                  <p className="text-gray-600">
                    想要交换这本书？请先
                    <button
                      onClick={() => navigate('/login')}
                      className="text-amber-600 hover:underline mx-1"
                    >
                      登录
                    </button>
                    。
                  </p>
                </div>
              )}

              {isOwner && (
                <div className="border-t mt-6 pt-6">
                  <p className="text-amber-600 flex items-center space-x-2">
                    <Check className="h-5 w-5" />
                    <span>这是您的图书</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
