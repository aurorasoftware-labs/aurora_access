for (const mode of ["selected", "page"]) document.getElementById(mode).addEventListener("click", async () => {
  const status = document.getElementById("status");
  document.querySelectorAll("button").forEach(button => button.disabled = true);
  try { const result = await chrome.runtime.sendMessage({ type: "capture", mode }); if (result.error) throw Error(result.error); status.textContent = "Text sent to Aurora Reader. You can switch to the new tab."; }
  catch (error) { status.textContent = error.message || "This page could not be read."; }
  finally { document.querySelectorAll("button").forEach(button => button.disabled = false); }
});
