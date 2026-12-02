"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

/** Next server actions often drop Turnstile's injected textarea — keep token in a hidden input. */
export default function TurnstileField({ siteKey }: { siteKey: string }) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState("");

  const mount = () => {
    const turnstile = window.turnstile;
    if (!box.current || !turnstile || widgetId.current) return;
    widgetId.current = turnstile.render(box.current, {
      sitekey: siteKey,
      theme: "auto",
      language: "vi",
      "response-field": false,
      callback: (t: string) => setToken(t),
      "expired-callback": () => setToken(""),
      "error-callback": () => setToken(""),
    });
  };

  useEffect(() => {
    mount();
  }, [siteKey]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={mount}
      />
      <input type="hidden" name="cf-turnstile-response" value={token} />
      <div ref={box} className="mt-3" />
    </>
  );
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          theme?: string;
          language?: string;
          "response-field"?: boolean;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
    };
  }
}
