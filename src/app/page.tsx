import Link from "next/link";
import { Icon } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
import { Peek } from "./peek";
import { TryDemo } from "./try-demo";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div className="art-home" aria-hidden />
      <SiteHeader><Link href="/rooms" className="btn max-[380px]:px-2.5"><Icon name="sign-in" /><span>Interviewer<span className="max-[380px]:sr-only"> sign-in</span></span></Link></SiteHeader>
      <main className="relative grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-y-11 pt-7 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] lg:gap-x-12 lg:px-14 lg:pt-0 xl:gap-x-18">
        <section className="px-5 md:px-14 lg:px-0">
          <h1 className="text-[42px] leading-[1.04] font-semibold tracking-[-.03em] text-balance md:text-[56px]">Live coding interviews in one browser tab</h1>
          <p className="mt-5 max-w-lg text-lg">Talk, chat and edit the same code. Tests run in your own browser. Candidates join from a link, with no account.</p>
          <div className="mt-7 flex flex-wrap gap-3 max-md:flex-col">
            <TryDemo />
            <Link href="/practice" className="btn btn-big">Practice alone</Link>
          </div>
          <p className="mt-4 max-w-[440px] text-sm text-mute">
            The demo opens a private room with a problem loaded. Use its invite link on a second device to be both people. It is deleted after a day.
          </p>
        </section>
        <Peek />
      </main>
      <footer className="relative flex flex-wrap items-center gap-x-7 gap-y-2 px-5 py-5 text-sm max-lg:justify-between max-lg:bg-ink md:px-14">
        <Link href="/nettest" className="flex items-center gap-2 underline-offset-4 hover:underline"><Icon name="network" />Test your network</Link>
        <span className="text-mute">Calls are never recorded.</span>
      </footer>
    </div>
  );
}
