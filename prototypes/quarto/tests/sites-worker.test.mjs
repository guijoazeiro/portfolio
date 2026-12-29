import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import worker from "../worker/index.js";

test("serves existing static assets without a fallback", async () => {
  const calls = [];
  const response = await worker.fetch(new Request("https://example.test/assets/app.js"), {
    ASSETS: {
      fetch: async (request) => {
        calls.push(new URL(request.url).pathname);
        return new Response("asset", { status: 200 });
      },
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["/assets/app.js"]);
});

test("falls back to index.html for an unknown app route", async () => {
  const calls = [];
  const response = await worker.fetch(
    new Request("https://example.test/flow/step-two?source=share", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async (request) => {
          const url = new URL(request.url);
          calls.push(url.pathname + url.search);
          return new Response(url.pathname === "/index.html" ? "app" : "missing", {
            status: url.pathname === "/index.html" ? 200 : 404,
          });
        },
      },
    },
  );

  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["/flow/step-two?source=share", "/index.html"]);
});

test("does not turn missing API or write requests into the app shell", async () => {
  for (const request of [
    new Request("https://example.test/api/missing", { headers: { accept: "application/json" } }),
    new Request("https://example.test/flow", { method: "POST", headers: { accept: "text/html" } }),
  ]) {
    let calls = 0;
    const response = await worker.fetch(request, {
      ASSETS: {
        fetch: async () => {
          calls += 1;
          return new Response("missing", { status: 404 });
        },
      },
    });

    assert.equal(response.status, 404);
    assert.equal(calls, 1);
  }
});

test("emits the files required by Sites packaging", async () => {
  await access(new URL("../dist/client/index.html", import.meta.url));
  await access(new URL("../dist/server/index.js", import.meta.url));
  await access(new URL("../dist/.openai/hosting.json", import.meta.url));
});

test("playlist and segments reject navigation and cross-site requests before reaching assets", async () => {
  for (const path of ["play.m3u8", "part-000.m4s", "init.mp4"]) {
    for (const headers of [
      {}, { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Dest": "document" },
      { "Sec-Fetch-Site": "cross-site", "Sec-Fetch-Dest": "audio" },
      { Referer: "https://other.test" },
    ]) {
      const response = await worker.fetch(new Request("https://example.test/stream/jay-z/" + path, { headers }), {
        ASSETS: { fetch: () => assert.fail("unexpected asset access") },
      });
      assert.equal(response.status, 403);
    }
  }
});

test("the player receives HLS with the right MIME, cache policy and range metadata", async () => {
  const headers = { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Dest": "empty" };
  const stream = "https://example.test/stream/jay-z/";
  const env = { ASSETS: { fetch: async () => new Response("segment", {
    status: 206, headers: { "Content-Range": "bytes 0-6/80" },
  }) } };
  const result = await worker.fetch(new Request(stream + "part-000.m4s", { headers }), env);
  assert.equal(result.status, 206);
  assert.equal(result.headers.get("Content-Range"), "bytes 0-6/80");
  assert.equal(result.headers.get("Cache-Control"), "private, no-store");
  assert.equal(result.headers.get("Content-Type"), "audio/mp4");
  assert.equal(await result.text(), "segment");
  const native = await worker.fetch(new Request(stream + "play.m3u8", {
    headers: { Referer: "https://example.test/" },
  }), env);
  assert.equal(native.headers.get("Content-Type"), "application/vnd.apple.mpegurl");
});
