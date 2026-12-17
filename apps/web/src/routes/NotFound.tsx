import { Link } from 'react-router'

export function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold">We could not find this page</h1>
      <p>Please check the link you were sent.</p>
      <Link
        to="/"
        className="bg-lamp text-night flex min-h-14 items-center rounded-2xl px-6 font-semibold"
      >
        Go to the start page
      </Link>
    </main>
  )
}
