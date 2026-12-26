import { useCallback, useEffect, useRef, useState } from 'react';

interface UseFullscreenOptions {
  targetRef?: React.RefObject<HTMLElement | null>;
  activeGameFullscreenGuard?: boolean;
  onBlockedBackAttempt?: () => void;
}

export function useFullscreen({
  targetRef,
  activeGameFullscreenGuard = false,
  onBlockedBackAttempt,
}: UseFullscreenOptions = {}) {
  const [nativeFs, setNativeFs] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [pseudoFullscreen, setPseudoFullscreen] = useState<boolean>(false);
  const guardPushedRef = useRef<boolean>(false);
  const blockedBackCbRef = useRef(onBlockedBackAttempt);
  blockedBackCbRef.current = onBlockedBackAttempt;

  const isFullscreen = nativeFs || pseudoFullscreen;

  useEffect(() => {
    const syncFs = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      const isNowNative = Boolean(fsEl);
      setNativeFs(isNowNative);
      if (!isNowNative && fsEl === null) {
        // When user explicitly exits native fullscreen via Esc or browser UI, leave pseudo off as well
        setPseudoFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs as EventListener);
    };
  }, []);

  const enterFullscreen = useCallback(async () => {
    const target = targetRef?.current ?? document.documentElement;
    if (!target) {
      setPseudoFullscreen(true);
      return;
    }
    const el = target as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        setNativeFs(true);
        return;
      }
      if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        setNativeFs(true);
        return;
      }
    } catch {
      // Blocked in iOS Safari / restricted iframe / headless fallback -> use CSS fullscreen mode cleanly
    }
    setPseudoFullscreen(true);
  }, [targetRef]);

  const exitFullscreen = useCallback(async () => {
    setPseudoFullscreen(false);
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    try {
      if (doc.fullscreenElement && doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // ignore
    }
    setNativeFs(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      void exitFullscreen();
    } else {
      void enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, isFullscreen]);

  // Browser / Android hardware back-button guard while in game fullscreen
  useEffect(() => {
    const shouldGuard = Boolean(activeGameFullscreenGuard && isFullscreen);
    if (!shouldGuard) {
      guardPushedRef.current = false;
      return;
    }

    if (!guardPushedRef.current) {
      try {
        window.history.pushState({ __iyiliklerFsGuard: true }, '');
        guardPushedRef.current = true;
      } catch {
        // ignore
      }
    }

    const onPopState = () => {
      if (activeGameFullscreenGuard && isFullscreen) {
        try {
          window.history.pushState({ __iyiliklerFsGuard: true }, '');
        } catch {
          // ignore
        }
        blockedBackCbRef.current?.();
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [activeGameFullscreenGuard, isFullscreen]);

  return {
    isFullscreen,
    isPseudoFullscreen: pseudoFullscreen && !nativeFs,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
