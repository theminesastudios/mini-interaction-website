import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">The page may have moved, or the bot may belong to another account.</p>
        <Link href="/" className="mt-5 inline-flex h-10 items-center rounded-md bg-black px-4 text-sm font-medium text-white dark:bg-white dark:text-black">Back to bots</Link>
      </div>
    </main>
  );
}
