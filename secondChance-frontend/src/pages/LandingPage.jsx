import { Link } from 'react-router-dom';
import { ArrowRight, Gift, Recycle, Search, ShieldCheck } from 'lucide-react';
import { resolveImageUrl } from '../services/apiClient';

const HOW_IT_WORKS = [
  {
    icon: Gift,
    title: 'List Unused Items',
    description: 'Snap a photo, add condition details, and post household goods you no longer need in under a minute.',
  },
  {
    icon: Search,
    title: 'Discover Locally',
    description: 'Filter by category, age, and condition to find free furniture, appliances, books, and essentials.',
  },
  {
    icon: ShieldCheck,
    title: 'Claim Safely',
    description: 'Atomic claim protection ensures only one neighbor reserves each item, plus community reviews.',
  },
];

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
            <Recycle className="h-4 w-4" />
            Community-Powered Zero-Waste Exchange
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-forest-950 sm:text-5xl lg:text-6xl">
            SecondChance
          </h1>

          <p className="mt-5 max-w-xl text-lg leading-relaxed text-stone-600">
            Give unused household items a second life. Connect with neighbors to donate what you no longer need and discover free, quality items instead of buying new.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/items"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-7 py-3.5 text-base font-bold text-white shadow-md shadow-emerald-900/15 transition hover:bg-emerald-900"
            >
              Get Started
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-base font-semibold text-stone-700 transition hover:border-emerald-400 hover:text-emerald-900"
            >
              Explore Categories
            </Link>
          </div>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-stone-200 pt-6">
            <div>
              <p className="text-2xl font-extrabold text-forest-900">100%</p>
              <p className="text-xs font-medium text-stone-500">Free to share</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-forest-900">8</p>
              <p className="text-xs font-medium text-stone-500">Item categories</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-forest-900">16+</p>
              <p className="text-xs font-medium text-stone-500">Ready listings</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative rounded-3xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-emerald-50 p-4">
                <img src={resolveImageUrl('/images/coffee-table.svg')} alt="Oak Coffee Table" className="h-28 w-full object-contain" />
                <p className="mt-2 text-xs font-bold text-forest-900">Furniture</p>
                <p className="text-[11px] text-stone-500">Like New · Free</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <img src={resolveImageUrl('/images/floor-lamp.svg')} alt="Arched Floor Lamp" className="h-28 w-full object-contain" />
                <p className="mt-2 text-xs font-bold text-amber-900">Home Decor</p>
                <p className="text-[11px] text-stone-500">Like New · Free</p>
              </div>
              <div className="rounded-2xl bg-sky-50 p-4">
                <img src={resolveImageUrl('/images/monitor.svg')} alt="IPS Monitor" className="h-28 w-full object-contain" />
                <p className="mt-2 text-xs font-bold text-sky-900">Electronics</p>
                <p className="text-[11px] text-stone-500">Like New · Free</p>
              </div>
              <div className="rounded-2xl bg-orange-50 p-4">
                <img src={resolveImageUrl('/images/kettle.svg')} alt="Pour-Over Kettle" className="h-28 w-full object-contain" />
                <p className="mt-2 text-xs font-bold text-orange-900">Kitchen</p>
                <p className="text-[11px] text-stone-500">Like New · Free</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-900 px-4 py-3 text-white">
              <span className="text-xs font-semibold">Verified sentiment reviews & safe claims</span>
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-2xl border border-stone-100 bg-[#faf8f5] p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-800 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-stone-900">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
