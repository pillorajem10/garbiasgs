import { useEffect } from "react";

export function usePreloadImage(url) {
  useEffect(() => {
    if (!url) return;
    const image = new Image();
    image.decoding = "async";
    image.src = url;
  }, [url]);
}
