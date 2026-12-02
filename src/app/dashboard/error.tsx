"use client";

import React, { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Dashboard Error]", error);
  }, [error]);

  return (
    <div className="p-8 max-w-2xl space-y-4">
      <h2 className="text-xl font-bold text-red-700">Dashboard Error</h2>
      <p className="text-sm text-neutral-600">
        We encountered an issue loading this view. Please try again.
      </p>
      {process.env.NODE_ENV !== "production" && (
        <pre className="text-xs bg-red-50 border border-red-200 rounded-lg p-4 overflow-auto text-red-800 whitespace-pre-wrap">
          {error.message}
        </pre>
      )}
      <button
        type="button"
        onClick={reset}
        className="px-5 py-2 rounded-full bg-neutral-950 text-white text-sm font-semibold"
      >
        Try Again
      </button>
    </div>
  );
}
