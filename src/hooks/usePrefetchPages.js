import { useEffect } from "react";
import { pageLoaders } from "@/routes/pageLoaders";
import { useAfterPageLoad } from "./useAfterPageLoad";

const PREFETCHED_PAGES = [
  "Services",
  "About",
  "Projects",
  "Contact",
  "Program",
  "MissionVision",
  "History",
  "Location",
  "ServiceDetail",
];
const SLOW_CONNECTION_TYPES = ["slow-2g", "2g"];

const isLimitedConnection = () => {
  const connection = navigator.connection;
  return Boolean(connection?.saveData) || SLOW_CONNECTION_TYPES.includes(connection?.effectiveType);
};

export function usePrefetchPages() {
  const isPageLoaded = useAfterPageLoad();

  useEffect(() => {
    if (!isPageLoaded || isLimitedConnection()) return undefined;

    let isCancelled = false;
    const queue = [...PREFETCHED_PAGES];

    const loadNext = () => {
      if (isCancelled || queue.length === 0) return;
      const name = queue.shift();
      pageLoaders[name]()
        .catch(() => {})
        .finally(() => {
          if (isCancelled) return;
          if ("requestIdleCallback" in window) window.requestIdleCallback(loadNext);
          else window.setTimeout(loadNext, 200);
        });
    };

    loadNext();
    return () => {
      isCancelled = true;
    };
  }, [isPageLoaded]);
}
