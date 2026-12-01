"use client";

import { GuidesError } from "@/views/guides/guides-error";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <GuidesError reset={reset} />;
}
