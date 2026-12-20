# Windows companion

The native reader uses Windows UI Automation and installed speech voices. Build with `powershell -NoProfile -File scripts/build-companion.ps1`; the output is `.deploy/companion/AuroraAccess.Companion.exe`. The GitHub build workflow publishes the executable as a build artifact. It is not code-signed; distributing a trusted signed installer remains release work.

Choose an app window, then Read application. The optional Ctrl+Alt+R shortcut reads the foreground app after the user enables it. Pause/resume/stop, installed voice and speed controls and text export are available. It does not capture screenshots, microphone audio or send content to an API. No background capture starts automatically. Password controls are excluded using the platform accessibility property; this is not a guarantee against sensitive text exposed incorrectly by another app. Users should avoid reading private content aloud in shared spaces.

Live evidence: compiled successfully on this Windows machine; launched through Computer Use; selected a synthetic Notepad document; the companion's extracted text field contained that document's text. This establishes real cross-app text extraction for Notepad only. Other apps, elevated/protected windows, complex reading order, hotkeys, screen readers and installer compatibility require further testing. It does not operate or modify other apps' controls. Windows UI Automation support varies by application.


Distribution artifacts now include the executable, README, SHA256SUMS.txt and distribution.json with the actual signature status. `scripts/package-companion.ps1` optionally signs with an approved certificate supplied through CI secrets; no certificate has been supplied in this session. The opt-in Ctrl+Alt+F shortcut reads the focused control in the other app. The help button explains that shortcut rather than reading Aurora's own focused button. Ctrl+Alt+R continues to read the foreground window.
