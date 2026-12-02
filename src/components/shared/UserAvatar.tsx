"use client";

import React, { useState } from "react";

export function UserAvatar({
  src,
  name,
  size = "md",
}: {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const dims =
    size === "xs"
      ? "w-6 h-6 text-[10px]"
      : size === "sm"
        ? "w-8 h-8 text-xs"
        : size === "lg"
          ? "w-14 h-14 text-lg"
          : size === "xl"
            ? "w-20 h-20 text-2xl"
            : "w-10 h-10 text-sm";

  const initials =
    (name || "U")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U";

  if (src && failedSrc !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || "User"}
        onError={() => setFailedSrc(src)}
        className={`${dims} rounded-full object-cover border border-neutral-200 bg-neutral-100 shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={name || "User"}
      className={`${dims} rounded-full bg-neutral-900 text-white font-semibold flex items-center justify-center border border-neutral-200 shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
