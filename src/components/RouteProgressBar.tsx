import { useEffect, useState } from 'react';

interface RouteProgressBarProps {
  routeKey: string;
}

export function RouteProgressBar({ routeKey }: RouteProgressBarProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(true);
    const t = window.setTimeout(() => setActive(false), 380);
    return () => window.clearTimeout(t);
  }, [routeKey]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-[80] pointer-events-none overflow-hidden no-print"
    >
      <div
        key={routeKey}
        className="h-full w-full bg-[#0a0a0a] origin-left animate-route-sweep"
      />
    </div>
  );
}
