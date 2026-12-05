import { useFocusEffect } from "expo-router";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { showVideoIn, webVideo } from "./engine.web";
import type { SurfaceHandle, SurfaceProps } from "./types";

/** The playing lesson's picture: the site's one <video>, moved in here while this shows. */
export const VideoSurface = forwardRef<SurfaceHandle, SurfaceProps>(function VideoSurface({ onFirstFrame }, ref) {
  const frame = useRef<HTMLElement | null>(null);
  // The website keeps pages under the one in front mounted: the page in front holds the video.
  useFocusEffect(useCallback(() => showVideoIn(frame.current!), []));
  const first = useRef(onFirstFrame);
  first.current = onFirstFrame;
  useEffect(() => {
    const v = webVideo();
    const drawn = () => first.current();
    if (v.readyState >= 2) drawn();
    v.addEventListener("loadeddata", drawn);
    return () => v.removeEventListener("loadeddata", drawn);
  }, []);
  useImperativeHandle(ref, () => ({
    fullscreen: () => {
      const v = webVideo() as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
      const box = frame.current?.parentElement;
      if (box?.requestFullscreen) void box.requestFullscreen().catch(() => v.webkitEnterFullscreen?.());
      else v.webkitEnterFullscreen?.();
    },
    pip: () => {
      const v = webVideo();
      if (document.pictureInPictureElement) void document.exitPictureInPicture();
      else void v.requestPictureInPicture?.().catch(() => {});
    },
  }));
  return <View ref={frame as never} style={StyleSheet.absoluteFill} />;
});
