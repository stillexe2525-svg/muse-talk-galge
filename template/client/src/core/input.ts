// Whether the microphone can be used on this screen.
//
// On Muse, the Android app opens the space in a WebView, where the microphone
// works. The desktop app and the web open it inside an iframe that is given no
// microphone, so getUserMedia fails with "Invalid security origin" and no
// permission dialog appears. Nothing inside the space can change that, so on
// such a screen the skin offers only the text field: the user types, and the
// character still answers aloud.

export type MicSupport = { usable: boolean; reason: string | null };

export function micSupport(): MicSupport {
  if (!window.isSecureContext) return { usable: false, reason: "安全な接続ではない画面" };
  if (!navigator.mediaDevices?.getUserMedia) return { usable: false, reason: "マイクの機能がない画面" };
  const policy = (document as unknown as { featurePolicy?: { allowsFeature?: (n: string) => boolean } }).featurePolicy;
  if (policy?.allowsFeature) {
    return policy.allowsFeature("microphone")
      ? { usable: true, reason: null }
      : { usable: false, reason: "この画面にはマイクの許可がない" };
  }
  // Without featurePolicy (Safari), an iframe is taken as one without a microphone.
  if (window.self !== window.top) return { usable: false, reason: "枠の中で開いている画面" };
  return { usable: true, reason: null };
}
