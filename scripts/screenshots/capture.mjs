// Takes iPhone-size screenshots of the web app (built in mock mode).
// Usage: node capture.mjs <web-build-dir> <out-dir> [screen...]
// With no screen names, every screen is captured.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { chromium, devices } from "playwright";

// ---------- Helpers ----------

// Waits until an element has stopped moving. The recipe screen scrolls itself
// to the bottom with an animation, and a screenshot taken mid-scroll is wrong.
// Checks the element's position on every animation frame; "still" means the
// same position for 10 frames in a row.
async function waitUntilStill(locator) {
  await locator.waitFor();
  await locator.evaluate(
    (element) =>
      new Promise((done) => {
        let lastTop = null;
        let stillFrames = 0;
        function check() {
          const top = element.getBoundingClientRect().top;
          stillFrames = top === lastTop ? stillFrames + 1 : 0;
          lastTop = top;
          if (stillFrames >= 10) done();
          else requestAnimationFrame(check);
        }
        check();
      }),
  );
}

// Reads VIEWPORT (like "375x667") and returns Playwright context options,
// or nothing when it isn't set.
function viewportOverride() {
  const value = process.env.VIEWPORT;
  if (!value) return {};
  const [width, height] = value.split("x").map(Number);
  return { viewport: { width, height } };
}

// ---------- Screens ----------
// Each screen has a name and a "reach" step that moves the page on from the
// previous screen. They run in this order, so they must stay in this order.
// To add a screen: add one entry here.

const SCREENS = [
  {
    name: "login",
    reach: async (page) => {
      await page.getByPlaceholder("Username").waitFor();
    },
  },
  {
    name: "ingredients",
    reach: async (page) => {
      await page.getByPlaceholder("Username").fill("sam");
      await page.getByPlaceholder("Password").fill("password123");
      await page.getByText("Continue").click();
      for (const name of ["Eggs", "Spinach", "Feta"]) {
        await page.getByText(name, { exact: false }).first().click();
      }
      await page.getByText("Think for me").waitFor();
    },
  },
  {
    name: "suggestions",
    reach: async (page) => {
      await page.getByText("Think for me").click();
      await page.getByText("Tomato Egg Fried Rice").waitFor();
    },
  },
  {
    name: "recipe",
    reach: async (page) => {
      await page.getByText("Spinach and Feta Omelette").first().click();
      // The app scrolls to the bottom on load. Let that finish, then go back
      // to the top so the title is in the picture.
      await waitUntilStill(page.getByText("Method"));
      // The suggestions card is still mounted under the recipe screen, so the
      // title text appears twice. The recipe screen is on top: take the last.
      await page.getByText("Spinach and Feta Omelette").last().evaluate((title) =>
        title.scrollIntoView({ block: "start" }),
      );
      await waitUntilStill(page.getByText("Method"));
    },
  },
  {
    name: "recipe-chat",
    reach: async (page) => {
      await page.getByPlaceholder("Ask or tweak").fill("Make it serve 4");
      await page.getByText("Send", { exact: true }).click();
      // The reply streams in: wait for its last words, then for the scrolling.
      await waitUntilStill(page.getByText("works well.", { exact: false }));
    },
  },
  {
    name: "recipe-chat-resumed",
    reach: async (page) => {
      // Send a second message and leave while the reply is still being written.
      await page.getByPlaceholder("Ask or tweak").fill("Can I add chilli?");
      await page.getByText("Send", { exact: true }).click();
      await page.getByText("Yes, you can", { exact: false }).nth(1).waitFor();
      await page.getByLabel("Back to Home").click();
      // Reopen the same suggestion: the whole chat should still be there.
      await page.getByText("Spinach and Feta Omelette").first().click();
      await waitUntilStill(page.getByText("works well.", { exact: false }).nth(1));
    },
  },
  {
    name: "profile",
    reach: async (page, baseUrl) => {
      // The recipe screen has no tab bar, so open the Profile tab's URL directly.
      // The saved login (localStorage) survives the reload.
      await page.goto(`${baseUrl}/profile`);
      await page.getByText("Vegetarian").first().waitFor();
    },
  },
  {
    name: "favourites",
    reach: async (page, baseUrl) => {
      // Open Profile, then tap the Favourites button to push the screen.
      await page.goto(`${baseUrl}/profile`);
      await page.getByText("Favourites", { exact: true }).click();
      await page.getByText("Chickpea Shakshuka").waitFor();
    },
  },
  {
    name: "tastes",
    reach: async (page, baseUrl) => {
      // Open Profile, then tap the My Tastes row to push the screen.
      await page.goto(`${baseUrl}/profile`);
      await page.getByText("My Tastes").first().click();
      await page.getByPlaceholder("Add your tastes here", { exact: false }).waitFor();
    },
  },
  // The set-up screens change who is logged in, so they stay at the end.
  {
    name: "setup-basics",
    reach: async (page, baseUrl) => {
      // Forget the saved login, then log in as "newcook": mock mode treats
      // that as a new account.
      await page.evaluate(() => localStorage.clear());
      await page.goto(baseUrl);
      await page.getByPlaceholder("Username").fill("newcook");
      await page.getByPlaceholder("Password").fill("password123");
      await page.getByText("Continue").click();
      await page.getByText("Butter", { exact: true }).waitFor();
    },
  },
  {
    name: "setup-diet",
    reach: async (page) => {
      await page.getByText("Next", { exact: true }).click();
      await page.getByText("Vegan", { exact: true }).waitFor();
    },
  },
  {
    name: "setup-done",
    reach: async (page) => {
      // Seeing an ingredient proves that set-up ends on Home.
      await page.getByText("Done", { exact: true }).click();
      await page.getByText("Eggs").first().waitFor();
    },
  },
];

// ---------- Command line ----------

function parseArgs(argv) {
  const [buildDir, outDir, ...requested] = argv;
  const known = SCREENS.map((s) => s.name);
  if (!buildDir || !outDir) {
    throw new Error("Usage: node capture.mjs <web-build-dir> <out-dir> [screen...]");
  }
  const unknown = requested.filter((name) => !known.includes(name));
  if (unknown.length > 0) {
    throw new Error(`Unknown screen: ${unknown.join(", ")}. Valid screens: ${known.join(", ")}`);
  }
  return {
    buildDir: resolve(buildDir),
    outDir: resolve(outDir),
    wanted: requested.length > 0 ? requested : known,
  };
}

// ---------- Static file server ----------

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
};

// Finds the file for a URL path: the exact file, then <path>.html (Expo's
// static export), then index.html so the app can handle any route itself.
function findFile(buildDir, urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const candidates = [join(buildDir, clean), join(buildDir, `${clean}.html`)];
  for (const file of candidates) {
    // The startsWith check stops "../" paths from escaping the build folder.
    if (file.startsWith(buildDir) && existsSync(file) && statSync(file).isFile()) return file;
  }
  return join(buildDir, "index.html");
}

function startServer(buildDir) {
  const server = createServer((request, response) => {
    const file = findFile(buildDir, request.url ?? "/");
    response.writeHead(200, { "Content-Type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

// ---------- Main ----------

// Walks the screens in order, saving a PNG for each wanted one,
// and stops after the last wanted screen.
async function walkScreens(page, baseUrl, wanted, outDir) {
  const lastIndex = Math.max(...wanted.map((name) => SCREENS.findIndex((s) => s.name === name)));
  for (const screen of SCREENS.slice(0, lastIndex + 1)) {
    await screen.reach(page, baseUrl);
    if (wanted.includes(screen.name)) {
      const file = join(outDir, `${screen.name}.png`);
      await page.screenshot({ path: file });
      console.log(`saved ${file}`);
    }
  }
}

async function main() {
  const { buildDir, outDir, wanted } = parseArgs(process.argv.slice(2));
  mkdirSync(outDir, { recursive: true });

  const server = await startServer(buildDir);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    // A new context starts with empty localStorage, so the login screen comes first.
    // VIEWPORT=375x667 overrides the device size, to check small phones (iPhone SE).
    const context = await browser.newContext({ ...devices["iPhone 15"], ...viewportOverride() });
    const page = await context.newPage();
    await page.goto(baseUrl);
    await walkScreens(page, baseUrl, wanted, outDir);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
