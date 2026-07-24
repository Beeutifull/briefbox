"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  // Prikaži samo /b/slug deo (kraće); kopira se pun URL.
  const shortPath = url.replace(/^https?:\/\/[^/]+/, "");

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-card py-1 pr-1 pl-3">
      <span className="text-xs text-muted-foreground">Javni link</span>
      <code className="font-mono text-xs text-foreground">{shortPath}</code>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? (
          <>
            <Check className="text-status-accepted" /> Kopirano
          </>
        ) : (
          <>
            <Copy /> Kopiraj
          </>
        )}
      </Button>
    </div>
  );
}
