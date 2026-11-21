import { useEffect, useRef, useState } from "react";
import { studioPhotoSources } from "@/utils/cdn";

const DEFAULT_SIZES = "100vw";

export default function StudioPhoto({
  photoPath,
  alt = "",
  width,
  height,
  sizes = DEFAULT_SIZES,
  priority = false,
  className,
  onLoad,
  onError,
}) {
  const { avifSrcSet, webpSrcSet, defaultSrc } = studioPhotoSources(photoPath);
  const [isLoaded, setIsLoaded] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    if (imageRef.current?.complete && imageRef.current.naturalWidth > 0) setIsLoaded(true);
  }, []);

  return (
    <picture data-oi-picture="">
      <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      <img
        ref={imageRef}
        src={defaultSrc}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={className}
        data-oi=""
        data-loaded={isLoaded ? "" : undefined}
        onLoad={(event) => {
          setIsLoaded(true);
          onLoad?.(event);
        }}
        onError={onError}
      />
    </picture>
  );
}
