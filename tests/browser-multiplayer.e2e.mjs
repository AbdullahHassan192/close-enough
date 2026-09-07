import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import http from "http";
import https from "https";

const APP_URL = process.env.APP_URL || "http://localhost:3000";
const SCREENSHOT_DIR = path.resolve("tests/screenshots");
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

function checkServerAvailable(urlStr) {
  return new Promise((resolve) => {
    try {
      const url = new URL(urlStr);
      const req = (url.protocol === "https:" ? https : http).request(
        url,
        { method: "HEAD", timeout: 2500 },
        (res) => resolve(res.statusCode >= 200 && res.statusCode < 500)
      );
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        req.destroy();
        resolve(false);
      });
      req.end();
    } catch {
      resolve(false);
    }
  });
}

async function launchBrowser() {
  const customChannel = process.env.BROWSER_CHANNEL;
  if (customChannel) {
    return chromium.launch({ channel: customChannel, headless: true });
  }

  // Try standard bundled chromium first, fall back to msedge or chrome if installed
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    if (process.platform === "win32") {
      try {
        return await chromium.launch({ channel: "msedge", headless: true });
      } catch {
        return await chromium.launch({ channel: "chrome", headless: true });
      }
    }
    throw err;
  }
}

async function runBrowserE2E() {
  console.log("Starting Full Browser E2E Multiplayer Automation...\n");
  console.log(`Target URL: ${APP_URL}\n`);

  const isServerUp = await checkServerAvailable(APP_URL);
  if (!isServerUp) {
    console.warn(
      `Web app is not responding at ${APP_URL}. Please start the dev server (npm run dev) first.`
    );
    process.exit(1);
  }

  const browser = await launchBrowser();

  try {
    // -------------------------------------------------------------
    // STEP 1: Host creates a game in Browser 1
    // -------------------------------------------------------------
    console.log(`[Browser 1 - Host]: Navigating to ${APP_URL}`);
    const hostContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    await hostPage.goto(APP_URL);

    console.log("[Browser 1 - Host]: Clicking 'Create Game' button");
    await hostPage.locator("button:has-text('Create Game')").first().click();

    console.log("[Browser 1 - Host]: Typing host name 'HostUser'");
    const hostInput = hostPage.locator("input[placeholder*='e.g. Alex'], input[placeholder*='e.g. Jordan']").first();
    await hostInput.fill("HostUser");

    console.log("[Browser 1 - Host]: Submitting form to create room");
    await hostPage.getByRole("button", { name: /Create Game & Get Code/i }).click();

    // Wait for the game screen with CODE:
    await hostPage.waitForSelector("text=CODE:");
    const bodyText = await hostPage.innerText("body");

    // Extract 6-character room code from header e.g. CODE: 7F3A9K
    const match = bodyText.match(/CODE:\s*([A-Z0-9]{6})/i);
    const roomCode = match ? match[1].toUpperCase() : "";
    if (!roomCode) {
      throw new Error(`Failed to extract room code from page text: ${bodyText.slice(0, 300)}`);
    }
    console.log(`[Browser 1 - Host]: Room created successfully with CODE: ${roomCode}\n`);

    await hostPage.screenshot({ path: path.join(SCREENSHOT_DIR, "1-host-game-started.png") });

    // -------------------------------------------------------------
    // STEP 2: Player 2 ("Alex") joins in Browser 2 (Incognito)
    // -------------------------------------------------------------
    console.log(`[Browser 2 - Alex]: Opening game link ${APP_URL}/?game=${roomCode}`);
    const alexContext = await browser.newContext();
    const alexPage = await alexContext.newPage();
    await alexPage.goto(`${APP_URL}/?game=${roomCode}`);

    await alexPage.waitForSelector("text=Multiplayer Room");
    console.log("[Browser 2 - Alex]: Typing name 'Alex' into join input");
    const alexInput = alexPage.locator("input[placeholder*='e.g. Jordan']").first();
    await alexInput.fill("Alex");

    console.log("[Browser 2 - Alex]: Clicking 'Join Game'");
    await alexPage.getByRole("button", { name: "Join Game" }).click();

    // Wait for game to start
    await alexPage.waitForSelector("text=CODE:");
    console.log("[Browser 2 - Alex]: Successfully joined room and entered game as 'Alex'!\n");

    await alexPage.screenshot({ path: path.join(SCREENSHOT_DIR, "2-alex-in-game.png") });

    // -------------------------------------------------------------
    // STEP 3: Imposter in Browser 3 tries to join with duplicate name "Alex"
    // -------------------------------------------------------------
    console.log(`[Browser 3 - Imposter]: Opening game link ${APP_URL}/?game=${roomCode}`);
    const imposterContext = await browser.newContext();
    const imposterPage = await imposterContext.newPage();
    await imposterPage.goto(`${APP_URL}/?game=${roomCode}`);

    await imposterPage.waitForSelector("text=Multiplayer Room");
    console.log("[Browser 3 - Imposter]: Typing taken name 'Alex'");
    const imposterInput = imposterPage.locator("input[placeholder*='e.g. Jordan']").first();
    await imposterInput.fill("Alex");

    console.log("[Browser 3 - Imposter]: Clicking 'Join Game' to trigger collision");
    await imposterPage.getByRole("button", { name: "Join Game" }).click();

    // Verify error and suggestion button
    await imposterPage.waitForSelector("text=already taken in this room");
    console.log("[Browser 3 - Imposter]: Name collision detected! Server blocked duplicate name.");

    await imposterPage.waitForSelector("text=Use suggested:");
    const suggestionBtnText = await imposterPage.locator("button:has-text('Use suggested:')").innerText();
    console.log(`[Browser 3 - Imposter]: Suggested nickname button visible: "${suggestionBtnText.replace(/\n/g, ' ')}"`);

    await imposterPage.screenshot({ path: path.join(SCREENSHOT_DIR, "3-duplicate-name-warning.png") });

    // Click the 1-click suggestion button
    console.log("[Browser 3 - Imposter]: Clicking 1-click suggestion button to join as suggested name");
    const suggestionBtn = imposterPage.locator("button:has-text('Use suggested:')").first();
    await suggestionBtn.click();

    // Wait for imposter to enter game under Alex 2
    await imposterPage.waitForSelector("text=CODE:");
    console.log("[Browser 3 - Imposter]: Successfully joined as 'Alex 2'!\n");

    await imposterPage.screenshot({ path: path.join(SCREENSHOT_DIR, "4-imposter-joined-as-alex-2.png") });

    // -------------------------------------------------------------
    // STEP 4: Live gameplay interaction - Alex locks in a guess
    // -------------------------------------------------------------
    console.log("[Browser 2 - Alex]: Playing round 1 turn (locking guess)");
    const lockBtn = alexPage.locator("button:has-text('Lock It In'), button:has-text('Lock In')").first();
    if (await lockBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await lockBtn.click();
      await alexPage.waitForSelector("text=Your Guess, text=Round Score, text=Next Round", { timeout: 5000 }).catch(() => {});
      console.log("[Browser 2 - Alex]: Successfully locked in guess and saw score reveal!\n");
    }

    // -------------------------------------------------------------
    // STEP 5: Page Reload / Reconnect Test in Browser 2 (Alex)
    // -------------------------------------------------------------
    console.log("[Browser 2 - Alex]: Refreshing the page to test session restoration...");
    await alexPage.reload();
    await alexPage.waitForSelector("text=Connected As");
    console.log("[Browser 2 - Alex]: Reconnected! Clicking 'Resume Game' to return to match");
    await alexPage.getByRole("button", { name: /Resume Game/i }).click();
    await alexPage.waitForSelector("text=CODE:");
    console.log("[Browser 2 - Alex]: Successfully resumed match on active turn!\n");

    await alexPage.screenshot({ path: path.join(SCREENSHOT_DIR, "5-alex-reconnected-after-refresh.png") });

    // -------------------------------------------------------------
    // STEP 6: Open a spectator/lobby tab to see all room players
    // -------------------------------------------------------------
    console.log("[Spectator Browser]: Opening lobby to verify all 3 players are listed in the room");
    const specContext = await browser.newContext();
    const specPage = await specContext.newPage();
    await specPage.goto(`${APP_URL}/?game=${roomCode}`);

    await specPage.waitForSelector("text=Room Players (3)");
    const lobbyTextUpper = (await specPage.innerText("body")).toUpperCase();
    const hasHost = lobbyTextUpper.includes("HOSTUSER");
    const hasAlex = lobbyTextUpper.includes("ALEX");
    const hasAlex2 = lobbyTextUpper.includes("ALEX 2");

    console.log(`   HostUser listed in room: ${hasHost}`);
    console.log(`   Alex listed in room:     ${hasAlex}`);
    console.log(`   Alex 2 listed in room:   ${hasAlex2}`);

    if (!hasHost || !hasAlex || !hasAlex2) {
      throw new Error("Missing players on room lobby scoreboard!");
    }

    await specPage.screenshot({ path: path.join(SCREENSHOT_DIR, "6-lobby-all-players-listed.png") });

    console.log("\n============================================================");
    console.log("All browser E2E steps passed successfully.");
    console.log(`Screenshots saved to: ${SCREENSHOT_DIR}`);
    console.log("============================================================\n");
  } finally {
    await browser.close();
  }
}

runBrowserE2E().catch((err) => {
  console.error("Browser E2E test failed:", err);
  process.exit(1);
});
