chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;
  (async () => {
    if (message.type === "capture" && sender.url === chrome.runtime.getURL("popup.html") && ["selected", "page"].includes(message.mode)) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !/^https?:/.test(tab.url || "")) throw Error("Open a readable webpage first.");
      const [capture] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: mode => {
        const selection = window.getSelection()?.toString().trim() || "";
        const content = mode === "selected" ? selection : (document.querySelector("article,main,[role=main]") || document.body).innerText;
        return { text: (content || "").trim().slice(0, 100000), title: document.title.slice(0, 120) };
      }, args: [message.mode] });
      if (!capture.result?.text) throw Error(message.mode === "selected" ? "Select some text on the page first." : "This page exposes no readable article text.");
      const token = crypto.randomUUID();
      // The temporary fragment is an opaque transfer ID, never the captured text.
      const target = await chrome.tabs.create({ url: "https://aurora-access.pages.dev/reader#aurora-import=" + token, active: false });
      await chrome.storage.session.set({ [token]: { ...capture.result, tabId: target.id, expires: Date.now() + 60000 } });
      sendResponse({ ok: true });
    } else if (message.type === "claim" && typeof message.token === "string" && /^[a-f0-9-]{36}$/.test(message.token) && sender.tab?.id && new URL(sender.url).origin === "https://aurora-access.pages.dev") {
      const pending = (await chrome.storage.session.get(message.token))[message.token];
      if (!pending || pending.tabId !== sender.tab.id || pending.expires < Date.now()) { sendResponse({ error: "Transfer expired. Send the text again from the source page." }); return; }
      await chrome.storage.session.remove(message.token);
      sendResponse({ text: pending.text, title: pending.title });
    } else sendResponse({ error: "Unsupported request." });
  })().catch(() => sendResponse({ error: "The page could not be transferred. Try selecting text or use Reader’s file input." }));
  return true;
});
chrome.tabs.onRemoved.addListener(async tabId => { const items = await chrome.storage.session.get(null); const expired = Object.entries(items).filter(([, value]) => value.tabId === tabId || value.expires < Date.now()).map(([key]) => key); if (expired.length) await chrome.storage.session.remove(expired); });

async function cleanupExpiredTransfers() { const items = await chrome.storage.session.get(null); const expired = Object.entries(items).filter(([, value]) => value.expires < Date.now()).map(([key]) => key); if (expired.length) await chrome.storage.session.remove(expired); }
chrome.runtime.onInstalled.addListener(() => chrome.alarms.create("expire-transfers", { periodInMinutes: 1 }));
chrome.runtime.onStartup.addListener(() => chrome.alarms.create("expire-transfers", { periodInMinutes: 1 }));
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === "expire-transfers") void cleanupExpiredTransfers(); });
