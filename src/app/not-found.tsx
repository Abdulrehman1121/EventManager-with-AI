import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
      <div className="text-4xl font-serif font-bold text-stone-900">404</div>
      <h1 className="text-xl font-bold text-stone-800">Page not found</h1>
      <p className="text-xs text-stone-500">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/"
        className="inline-block bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
      >
        Return to Mehfilo Home
      </Link>
    </div>
  );
}
