import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-semibold text-forest-900">
          <Leaf className="h-4 w-4 text-emerald-700" />
          <span>SecondChance</span>
          <span className="font-normal text-stone-400">· Reuse together</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/items" className="transition hover:text-emerald-800">
            Browse
          </Link>
          <Link to="/search" className="transition hover:text-emerald-800">
            Search
          </Link>
          <Link to="/register" className="transition hover:text-emerald-800">
            Create Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
