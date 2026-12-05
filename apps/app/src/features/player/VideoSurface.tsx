import { VideoView } from "expo-video";
import { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet } from "react-native";
import { nativePlayer } from "./engine";
import type { SurfaceHandle, SurfaceProps } from "./types";

export const VideoSurface = forwardRef<SurfaceHandle, SurfaceProps>(function VideoSurface({ onFirstFrame }, ref) {
  const view = useRef<VideoView>(null);
  useImperativeHandle(ref, () => ({
    fullscreen: () => void view.current?.enterFullscreen().catch(() => {}),
    pip: () => void view.current?.startPictureInPicture().catch(() => {}),
  }));
  return (
    <VideoView
      ref={view}
      player={nativePlayer()}
      nativeControls={false}
      contentFit="contain"
      allowsPictureInPicture
      // Full screen is the phone on its side; turning it back upright leaves it.
      fullscreenOptions={{ enable: true, orientation: "landscape", autoExitOnRotate: true }}
      startsPictureInPictureAutomatically={false}
      // A texture moves with the page as it slides in and out; a surface lags behind it.
      surfaceType="textureView"
      onFirstFrameRender={onFirstFrame}
      style={StyleSheet.absoluteFill}
    />
  );
});
