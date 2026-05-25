import { Link } from 'react-router-dom';
import { Book, BookStatus } from '../../shared/types';

interface BookCardProps {
  book: Book;
  showOwner?: boolean;
}

const statusLabels: Record<BookStatus, string> = {
  available: '可交换',
  exchanging: '交换中',
  exchanged: '已交换',
};

const statusColors: Record<BookStatus, string> = {
  available: 'bg-green-100 text-green-800',
  exchanging: 'bg-yellow-100 text-yellow-800',
  exchanged: 'bg-gray-100 text-gray-800',
};

export default function BookCard({ book, showOwner = false }: BookCardProps) {
  return (
    <Link to={`/book/${book.id}`}>
      <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
        <div className="relative h-48 bg-gray-100">
          {book.cover ? (
            <img
              src={book.cover}
              alt={book.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-100 to-amber-200">
              <span className="text-4xl">📚</span>
            </div>
          )}
          <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded-full ${statusColors[book.status]}`}>
            {statusLabels[book.status]}
          </span>
        </div>
        <div className="p-4">
          <h3 className="text-lg font-semibold text-gray-800 truncate mb-1">
            {book.title}
          </h3>
          <p className="text-sm text-gray-600 mb-2">{book.author}</p>
          {book.category && (
            <span className="inline-block px-2 py-1 bg-amber-50 text-amber-700 text-xs rounded-full">
              {book.category}
            </span>
          )}
          {showOwner && book.user && (
            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center space-x-2">
              <div className="w-6 h-6 rounded-full bg-amber-200 flex items-center justify-center">
                <span className="text-xs font-medium text-amber-700">
                  {book.user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm text-gray-600">{book.user.username}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
