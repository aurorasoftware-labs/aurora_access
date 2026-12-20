# Browser text bridge

Download `/downloads/aurora-browser-extension.zip`, extract it and review its source before installing it through your browser or organisation's approved extension process. In Chrome/Edge developer installations, select the extracted directory containing manifest.json with Load unpacked. Public store publication requires a separate owner submission and store approval; it was not performed.

Open a readable webpage, choose the Aurora action and select **Send selected text** or **Send visible article**. Aurora Reader opens in a new tab. Sign in or explicitly choose guest access if required. Nothing automatically starts speech or AI processing. Capture is limited to 100,000 characters; form input/password values are not read. For large pages, select the relevant passage first.

Version 0.2.0 adds selection context-menu actions for Read, Simplify and Translate. The extension requests contextMenus, activeTab, scripting, storage and alarms, plus access to the production Aurora origin only. It has no all-sites background reader. Text moves through extension session memory with an opaque, single-use transfer ID bound to the destination tab. The fragment contains no captured content. Transfer access expires after one minute; periodic cleanup removes expired items. No source URL or cookies are copied.

This package works with the production origin https://aurora-access.pages.dev. Preview domains are not granted extension access. Protected browser pages, extension stores and cross-origin embedded frames may refuse capture. You can always paste content or open a saved HTML/TXT/MD file in Web Reader.

Build the zip with `scripts/package-extension.ps1`. CI publishes a browser-extension artifact. Message isolation was checked using a synthetic extension runtime; installation and cross-browser live acceptance remain separate.
