import Link from "next/link";
import { TryDemo } from "./try-demo";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-8 sm:py-12">
      <header className="flex items-center justify-between">
        <span className="font-semibold">Pairlane</span>
        <Link href="/rooms" className="text-sm text-mute hover:text-fg">Interviewer sign-in</Link>
      </header>
      <section className="my-auto py-16">
        <h1 className="max-w-xl text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">Live coding interviews in one browser tab</h1>
        <p className="mt-5 max-w-lg text-lg text-mute">Talk, chat and edit the same code. Tests run in your own browser. Candidates join from a link, with no account.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <TryDemo />
          <Link href="/practice" className="btn min-h-11 px-5 text-base">Practice alone</Link>
        </div>
        <p className="mt-4 max-w-lg text-sm text-mute">
          The demo opens a private room with a problem loaded. Use its invite link on a second device to be both people. It is deleted after a day.
        </p>
      </section>
      <footer className="flex gap-5 border-t border-line pt-4 text-sm text-mute">
        <Link href="/nettest" className="hover:text-fg">Test your network</Link>
        <span>Calls are never recorded.</span>
      </footer>
    </main>
  );
}
