import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, LogOut, PlusCircle, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-emerald-800' : 'text-stone-600 hover:text-emerald-800'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#faf8f5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-forest-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <span>SecondChance</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/items" className={navLinkClass}>
            Browse Items
          </NavLink>
          <NavLink to="/search" className={navLinkClass}>
            Search
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/items/new" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <PlusCircle className="h-4 w-4" />
                Give an Item
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 transition hover:border-emerald-300 hover:text-emerald-900"
              >
                <UserCircle className="h-4 w-4 text-emerald-700" />
                <span className="hidden sm:inline">{user.firstName}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-200/70 hover:text-stone-900"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-200/70"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
              >
                Join Free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
