import dji0020 from "../assets/posters/DJI_0020_trimmed.webp";
import dji0049 from "../assets/posters/DJI_0049_trimmed.webp";
import dji0224 from "../assets/posters/DJI_0224_trimmed.webp";
import dji0237 from "../assets/posters/DJI_0237_trimmed.webp";
import dji0237Clip2 from "../assets/posters/DJI_0237_trimmed_clip2.webp";
import dji0252 from "../assets/posters/DJI_0252_trimmed.webp";
import garbiaCharity from "../assets/posters/garbiaCharity.webp";

const POSTERS_BY_VIDEO_NAME = {
  DJI_0020_trimmed: dji0020,
  DJI_0049_trimmed: dji0049,
  DJI_0224_trimmed: dji0224,
  DJI_0237_trimmed: dji0237,
  DJI_0237_trimmed_clip2: dji0237Clip2,
  DJI_0252_trimmed: dji0252,
  garbiaCharity,
};

const VIDEO_NAME_PATTERN = /\/([^/]+)\.[^./?]+(\?.*)?$/;

export function videoPoster(videoSrc) {
  const videoName = VIDEO_NAME_PATTERN.exec(videoSrc ?? "")?.[1];
  return POSTERS_BY_VIDEO_NAME[videoName];
}
