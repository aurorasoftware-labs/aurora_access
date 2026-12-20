import { firebaseUserCount } from "../apps/api/firebase-metrics";
import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { contrastRatio } from "../apps/web/src/Contrast";
import { route } from "../apps/api";
test("contrast uses full precision and known WCAG reference pairs", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  expect(contrastRatio("#777777", "#777777")).toBe(1);
  expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5);
  expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThan(4.5);
  expect(() => contrastRatio("invalid", "#ffffff")).toThrow();
});
test.each([
  ["glossary", "glossary"],
  ["takeaways", "key takeaways"],
  ["steps", "step by step"],
] as const)(
  "%s requests select the corresponding provider instruction",
  async (format, instruction) => {
    let captured = "";
    const model = "synthetic-" + format;
    const fetcher: typeof fetch = async (url, init) => {
      if (String(url).endsWith("/models"))
        return Response.json({ data: [{ id: model }] });
      captured = JSON.parse(String(init?.body)).messages[0].content;
      return Response.json({
        choices: [
          {
            message: {
              content: "Synthetic test output; not a live provider result.",
            },
          },
        ],
      });
    };
    await route(
      [{ name: "groq", key: "synthetic", textModel: model }],
      {
        operation: "simplify",
        text: "Plants use sunlight.",
        format,
        mode: "Simple",
        language: "English",
        consent: true,
      },
      fetcher,
    );
    expect(captured.toLowerCase()).toContain(instruction);
    expect(captured).toContain("untrusted source material");
  },
);
test("built offline worker precaches initial code and styles while bypassing APIs", async () => {
  const listeners: Record<string, (event: unknown) => void> = {};
  let precached: string[] = [];
  const cache = {
    addAll: async (urls: string[]) => {
      precached = urls;
    },
    match: async () => new Response("offline shell"),
  };
  vm.runInNewContext(readFileSync("dist/sw.js", "utf8"), {
    URL,
    Response,
    location: { origin: "https://aurora-access.pages.dev" },
    self: {
      addEventListener: (type: string, handler: (event: unknown) => void) => {
        listeners[type] = handler;
      },
      skipWaiting: () => {},
    },
    caches: { open: async () => cache },
    fetch: async () => {
      throw Error("offline");
    },
  });
  let installed = Promise.resolve();
  listeners.install({
    waitUntil: (promise: Promise<void>) => {
      installed = promise;
    },
  });
  await installed;
  expect(precached.some((url) => /\/assets\/.+\.js$/.test(url))).toBe(true);
  expect(precached.some((url) => /\/assets\/.+\.css$/.test(url))).toBe(true);
  let intercepted = false;
  listeners.fetch({
    request: {
      url: "https://aurora-access.pages.dev/api/demo/quota",
      method: "GET",
      mode: "cors",
    },
    respondWith: () => {
      intercepted = true;
    },
  });
  expect(intercepted).toBe(false);
  let navigation: Promise<Response> | undefined;
  listeners.fetch({
    request: {
      url: "https://aurora-access.pages.dev/reader",
      method: "GET",
      mode: "navigate",
    },
    respondWith: (response: Promise<Response>) => {
      navigation = response;
    },
  });
  expect(await (await navigation!).text()).toBe("offline shell");
});
test("extension transfer is bound to the destination tab and can be claimed only once", async () => {
  const items: Record<string, unknown> = {
    token: { text: "Synthetic lesson", tabId: 7, expires: Date.now() + 60000 },
  };
  let listener: (
    message: unknown,
    sender: unknown,
    respond: (value: unknown) => void,
  ) => void;
  const chrome = {
    runtime: {
      id: "synthetic-extension",
      getURL: (path: string) =>
        "chrome-extension://synthetic-extension/" + path,
      onMessage: {
        addListener: (handler: typeof listener) => {
          listener = handler;
        },
      },
      onInstalled: { addListener: () => {} },
      onStartup: { addListener: () => {} },
    },
    storage: {
      session: {
        get: async (key: string) => ({ [key]: items[key] }),
        remove: async (key: string) => {
          delete items[key];
        },
      },
    },
    tabs: { onRemoved: { addListener: () => {} } },
    alarms: { onAlarm: { addListener: () => {} } },
    contextMenus: { onClicked: { addListener: () => {} } },
  };
  vm.runInNewContext(
    readFileSync("apps/browser-extension/background.js", "utf8"),
    { chrome, URL, crypto },
  );
  const token = "a".repeat(36);
  items[token] = items.token;
  const claim = (tabId: number) =>
    new Promise<{ text?: string; error?: string }>((resolve) =>
      listener(
        { type: "claim", token },
        {
          id: chrome.runtime.id,
          tab: { id: tabId },
          url: "https://aurora-access.pages.dev/reader",
        },
        (value) => resolve(value as { text?: string; error?: string }),
      ),
    );
  expect((await claim(8)).text).toBeUndefined();
  expect((await claim(7)).text).toBe("Synthetic lesson");
  expect((await claim(7)).text).toBeUndefined();
});

test("missing Firebase metrics credentials report unavailable rather than invented account counts", async () => {
  expect(
    await firebaseUserCount({ FIREBASE_PROJECT_ID: "synthetic-project" }),
  ).toMatchObject({ configured: false });
});
