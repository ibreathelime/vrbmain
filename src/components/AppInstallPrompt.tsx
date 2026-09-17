import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function AppInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [shareSupported, setShareSupported] = useState(false);

  useEffect(() => {
    const updateStandaloneState = () => {
      const standaloneMode = window.matchMedia("(display-mode: standalone)").matches;
      const iosStandalone = "standalone" in window.navigator && (window.navigator as Navigator & { standalone?: boolean }).standalone;
      setIsStandalone(standaloneMode || Boolean(iosStandalone));
    };

    updateStandaloneState();

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleChange = () => updateStandaloneState();

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
    } else {
      mediaQuery.addListener(handleChange);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    setShareSupported(Boolean(window.navigator.share));

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener("change", handleChange);
      } else {
        mediaQuery.removeListener(handleChange);
      }
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleShare = async () => {
    const shareData = {
      title: "Vrbania",
      text: "Shop verified fashion brands on Vrbania.",
      url: window.location.origin,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.origin);
      }
    } catch (error) {
      console.info("Share canceled or unsupported.", error);
    }
  };

  if (isStandalone) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 rounded-2xl border border-border/80 bg-background/90 p-3 shadow-lg backdrop-blur-md sm:inset-x-auto sm:right-4 sm:w-[320px]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Open like a normal app</p>
          <p className="text-xs text-muted-foreground">Install Vrbania to your home screen</p>
        </div>
        {deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstall}
            className="rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Install
          </button>
        ) : null}
      </div>

      {shareSupported ? (
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center rounded-full border border-input bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          Share app
        </button>
      ) : null}
    </div>
  );
}
