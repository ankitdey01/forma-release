import { Zap } from "lucide-react";
import { GlassButton } from "@/components/ui/glass-button";

function DottedBackground() {
  return (
    <svg aria-hidden="true" width="100%" height="100%" className="pointer-events-none absolute inset-0">
      <defs>
        <pattern patternUnits="userSpaceOnUse" height="30" width="30" id="dottedGrid">
          <circle fill="currentColor" opacity=".3" r="1" cy="2" cx="2" />
        </pattern>
      </defs>
      <rect fill="url(#dottedGrid)" height="100%" width="100%" />
    </svg>
  );
}

export default function GlassButtonDemo() {
  return (
    <div className="relative flex min-h-screen w-full flex-wrap items-center justify-center gap-6 bg-background p-10">
      <DottedBackground />
      <GlassButton size="sm">Small</GlassButton>
      <GlassButton contentClassName="flex items-center gap-2">
        <span>Generate</span>
        <Zap size={20} />
      </GlassButton>
      <GlassButton size="lg" tone="accent">Submit</GlassButton>
      <GlassButton size="icon" aria-label="Generate"><Zap size={20} /></GlassButton>
    </div>
  );
}
