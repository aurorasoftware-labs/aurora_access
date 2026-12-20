const transferToken = new URLSearchParams(location.hash.slice(1)).get("aurora-import");
if (transferToken) {
  (async () => {
    // Give the background task time to attach the newly created destination tab.
    let payload;
    for (let i = 0; i < 10; i++) { payload = await chrome.runtime.sendMessage({ type: "claim", token: transferToken }); if (payload.text) break; await new Promise(resolve => setTimeout(resolve, 200)); }
    if (!payload?.text) return;
    let attempts = 0;
    const nonce = crypto.randomUUID();
    const deliver = () => window.postMessage({ type: "AURORA_BROWSER_TEXT", nonce, text: payload.text, title: payload.title, destination: payload.destination }, location.origin);
    const timer = setInterval(() => { if (++attempts > 20) { clearInterval(timer); window.removeEventListener("message", acknowledged); } else deliver(); }, 300);
    function acknowledged(event) { if (event.source === window && event.origin === location.origin && event.data?.type === "AURORA_BROWSER_TEXT_ACK" && event.data.nonce === nonce) { clearInterval(timer); window.removeEventListener("message", acknowledged); } }
    window.addEventListener("message", acknowledged);
    deliver();
  })().catch(() => {});
}
