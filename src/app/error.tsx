"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="loading">
      <h1>We couldn’t load this page.</h1>
      <p>Please try again. Your saved work is safe.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
