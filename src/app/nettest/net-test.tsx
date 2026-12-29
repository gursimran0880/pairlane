"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
import { STUN_URLS, classify, type Mapping } from "@/lib/ice";

type Report = { mapping: Mapping; v4: number; v6: number; answered: number; ms: number };

const EXPLAIN: Record<Mapping, { title: string; body: string }> = {
  consistent: {
    title: "Direct calls should work",
    body: "Both servers saw the same public address, so another person can usually reach this device directly.",
  },
  varies: {
    title: "Direct calls may fail",
    body: "This network uses a different public port for each destination. A direct call works only if the other person's network is permissive.",
  },
  blocked: {
    title: "Direct calls are probably blocked",
    body: "Neither server returned a public address. A firewall or VPN may be blocking UDP.",
  },
  unknown: {
    title: "Not enough information",
    body: "Fewer than two servers answered, so there is nothing to compare. Try again.",
  },
};

/** Gathers the public addresses these servers report for one local socket. */
async function gather(urls: string[]) {
  const pc = new RTCPeerConnection({ iceServers: urls.map((url) => ({ urls: url })) });
  const v4 = new Set<string>();
  const v6 = new Set<string>();
  try {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 8000);
      pc.onicecandidate = ({ candidate }) => {
        if (!candidate || !candidate.candidate) {
          clearTimeout(timer);
          resolve();
          return;
        }
        if (candidate.type !== "srflx" || candidate.protocol !== "udp") return;
        (candidate.address?.includes(":") ? v6 : v4).add(`${candidate.address}:${candidate.port}`);
      };
      pc.createDataChannel("probe");
      pc.setLocalDescription().catch(() => resolve());
    });
  } finally {
    pc.close();
  }
  return { v4: [...v4], v6: [...v6] };
}

async function probe(): Promise<Report> {
  const started = performance.now();
  // The browser reports identical answers only once, so one address from the
  // shared socket could mean "both agree" or "one is down". Asking each server
  // alone tells the two apart.
  const [shared, ...alone] = await Promise.all([gather(STUN_URLS), ...STUN_URLS.map((u) => gather([u]))]);
  const answered = alone.filter((r) => r.v4.length > 0).length;
  return {
    mapping: classify(shared.v4, answered),
    v4: shared.v4.length,
    v6: shared.v6.length,
    answered,
    ms: Math.round(performance.now() - started),
  };
}

export function NetTest() {
  const [report, setReport] = useState<Report | null>(null);

  const run = useCallback(async () => {
    setReport(null);
    setReport(await probe());
  }, []);

  useEffect(() => {
    let live = true;
    probe().then((r) => live && setReport(r));
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-5 py-4 md:px-6 md:py-8">
        <h1 className="page-title">Network test</h1>
        <p className="mt-2.5 max-w-xl text-base text-mute">
          Calls go directly between the two people. This page checks whether your current network allows
          that. Run it on each network you plan to use. Your address is not shown or stored.
        </p>
        <section aria-live="polite" className="mt-6 min-h-44 max-w-xl rounded-panel border border-line bg-panel p-5">
          {report ? (
            <>
              <h2 className="text-lg font-semibold" data-testid="verdict">{EXPLAIN[report.mapping].title}</h2>
              <p className="mt-1 text-mute">{EXPLAIN[report.mapping].body}</p>
              <p className="mt-4 font-mono text-sm text-mute" data-testid="detail">
                {report.mapping} · IPv4 mappings {report.v4} · IPv6 mappings {report.v6} · servers that answered {report.answered} · {report.ms} ms
              </p>
            </>
          ) : (
            <p className="flex items-center gap-2 text-mute"><Icon name="busy" />Checking, up to 8 seconds…</p>
          )}
        </section>
        <button className="btn mt-4" onClick={run} disabled={!report}><Icon name="network" />Test again</button>
      </main>
    </>
  );
}
