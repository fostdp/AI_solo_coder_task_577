import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, MapPin, Phone, Book, ArrowLeftRight, Check, X, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { Book as BookType, Exchange } from '../../shared/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const exchangeStatusLabels: Record<string, string> = {
  pending: '待处理',
  accepted: '已接受',
  rejected: '已拒绝',
};

const exchangeStatusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, token, isAuthenticated, updateProfile } = useAuthStore();
  const [myBooks, setMyBooks] = useState<BookType[]>([]);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'books' | 'exchanges'>('books');
  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      const [booksRes, exchangesRes] = await Promise.all([
        fetch(`${API_URL}/api/books/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/exchanges`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const booksData = await booksRes.json();
      const exchangesData = await exchangesRes.json();

      if (booksData.success) {
        setMyBooks(booksData.data);
      }
      if (exchangesData.success) {
        setExchanges(exchangesData.data);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptExchange = async (exchangeId: number) => {
    setActionLoading(exchangeId);
    try {
      const response = await fetch(`${API_URL}/api/exchanges/${exchangeId}/accept`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
      }
    } catch (error) {
      console.error('接受交换失败:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectExchange = async (exchangeId: number) => {
    setActionLoading(exchangeId);
    try {
      const response = await fetch(`${API_URL}/api/exchanges/${exchangeId}/reject`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
      }
    } catch (error) {
      console.error('拒绝交换失败:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateProfile = async () => {
    setActionLoading(-1);
    await updateProfile({ address, phone });
    setEditingProfile(false);
    setActionLoading(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent"></div>
      </div>
    );
  }

  const pendingExchanges = exchanges.filter(
    (e) => e.status === 'pending' && e.responderId === user?.id
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* 个人信息卡片 */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-3xl font-bold text-white">
                  {user?.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">{user?.username}</h1>
                <p className="text-gray-600 flex items-center mt-1">
                  <Mail className="h-4 w-4 mr-2" />
                  {user?.email}
                </p>
              </div>
            </div>
            <button
              onClick={() => setEditingProfile(!editingProfile)}
              className="px-4 py-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
            >
              {editingProfile ? '取消' : '编辑资料'}
            </button>
          </div>

          {editingProfile ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="inline h-4 w-4 mr-1" />
                  邮寄地址
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="请输入您的邮寄地址"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Phone className="inline h-4 w-4 mr-1" />
                  联系电话
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="请输入您的联系电话"
                />
              </div>
              <button
                onClick={handleUpdateProfile}
                disabled={actionLoading === -1}
                className="w-full py-3 bg-amber-600 text-white rounded-xl font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
              >
                保存
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 flex items-center mb-1">
                  <MapPin className="h-4 w-4 mr-2" />
                  邮寄地址
                </p>
                <p className="text-gray-800">{user?.address || '未设置'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 flex items-center mb-1">
                  <Phone className="h-4 w-4 mr-2" />
                  联系电话
                </p>
                <p className="text-gray-800">{user?.phone || '未设置'}</p>
              </div>
            </div>
          )}
        </div>

        {/* 标签页 */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab('books')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-colors ${
              activeTab === 'books'
                ? 'bg-amber-600 text-white shadow-lg'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Book className="h-5 w-5" />
            <span>我的图书 ({myBooks.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('exchanges')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-colors relative ${
              activeTab === 'exchanges'
                ? 'bg-amber-600 text-white shadow-lg'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ArrowLeftRight className="h-5 w-5" />
            <span>交换请求 ({exchanges.length})</span>
            {pendingExchanges.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {pendingExchanges.length}
              </span>
            )}
          </button>
        </div>

        {/* 我的图书 */}
        {activeTab === 'books' && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            {myBooks.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📚</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">暂无图书</h3>
                <p className="text-gray-500 mb-4">快去发布您的第一本闲置图书吧！</p>
                <button
                  onClick={() => navigate('/publish')}
                  className="px-6 py-3 bg-amber-600 text-white rounded-xl font-medium hover:bg-amber-700 transition-colors"
                >
                  发布图书
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {myBooks.map((book) => (
                  <div
                    key={book.id}
                    className="flex space-x-4 p-4 border border-gray-200 rounded-xl hover:border-amber-300 transition-colors"
                  >
                    <div className="w-20 h-28 bg-gradient-to-br from-amber-100 to-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      {book.cover ? (
                        <img
                          src={book.cover}
                          alt={book.title}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Book className="h-8 w-8 text-amber-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 truncate">{book.title}</h3>
                      <p className="text-sm text-gray-600">{book.author}</p>
                      <span
                        className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                          exchangeStatusColors[book.status] || ''
                        }`}
                      >
                        {exchangeStatusLabels[book.status] || book.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 交换请求 */}
        {activeTab === 'exchanges' && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            {exchanges.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🔄</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">暂无交换请求</h3>
                <p className="text-gray-500">浏览图书，发起您的第一次交换吧！</p>
              </div>
            ) : (
              <div className="space-y-4">
                {exchanges.map((exchange) => {
                  const isRequester = exchange.requesterId === user?.id;
                  const myBook = isRequester ? exchange.requesterBook : exchange.responderBook;
                  const otherBook = isRequester ? exchange.responderBook : exchange.requesterBook;
                  const otherUser = isRequester ? exchange.responder : exchange.requester;

                  return (
                    <div
                      key={exchange.id}
                      className="border border-gray-200 rounded-xl p-6 hover:border-amber-300 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="text-sm text-gray-500 mb-1">
                            {isRequester ? '我发起的交换请求' : '收到的交换请求'}
                          </p>
                          <span
                            className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${exchangeStatusColors[exchange.status]}`}
                          >
                            {exchangeStatusLabels[exchange.status]}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 mb-4">
                        <div className="flex-1">
                          <p className="text-sm text-gray-500 mb-1">我的图书</p>
                          <div className="flex items-center space-x-2">
                            <div className="w-12 h-16 bg-amber-100 rounded flex items-center justify-center">
                              <Book className="h-6 w-6 text-amber-400" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">{myBook.title}</p>
                              <p className="text-sm text-gray-500">{myBook.author}</p>
                            </div>
                          </div>
                        </div>
                        <div className="text-2xl text-amber-500">↔</div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-500 mb-1">对方图书</p>
                          <div className="flex items-center space-x-2">
                            <div className="w-12 h-16 bg-gray-100 rounded flex items-center justify-center">
                              <Book className="h-6 w-6 text-gray-400" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">{otherBook.title}</p>
                              <p className="text-sm text-gray-500">{otherBook.author}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-amber-200 rounded-full flex items-center justify-center">
                            <span className="text-sm font-semibold text-amber-700">
                              {otherUser.username.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm text-gray-600">交换对象：{otherUser.username}</span>
                        </div>

                        {/* 地址信息（交换成功后显示） */}
                        {exchange.status === 'accepted' && (
                          <div className="flex space-x-4 text-sm">
                            {exchange.requesterAddress && (
                              <div className="text-gray-600">
                                <span className="font-medium">对方地址：</span>
                                {isRequester ? exchange.responderAddress : exchange.requesterAddress}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 操作按钮（仅对收到的待处理请求显示） */}
                        {!isRequester && exchange.status === 'pending' && (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleAcceptExchange(exchange.id)}
                              disabled={actionLoading === exchange.id}
                              className="flex items-center space-x-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" />
                              <span>接受</span>
                            </button>
                            <button
                              onClick={() => handleRejectExchange(exchange.id)}
                              disabled={actionLoading === exchange.id}
                              className="flex items-center space-x-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                              <X className="h-4 w-4" />
                              <span>拒绝</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
