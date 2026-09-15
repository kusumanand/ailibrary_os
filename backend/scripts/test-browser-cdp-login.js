const { spawn } = require('child_process');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const DEBUG_PORT = 9222;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 1;
    this.callbacks = new Map();
    this.events = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.callbacks.has(data.id)) {
        const { resolve, reject } = this.callbacks.get(data.id);
        this.callbacks.delete(data.id);
        if (data.error) reject(data.error);
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }

  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    return res.result ? res.result.value : null;
  }

  close() {
    if (this.ws) {
      try { this.ws.close(); } catch {}
    }
  }

  async clickElement(selectorExpression) {
    const coords = await this.evaluate(`
      (() => {
        const el = ${selectorExpression};
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = el.getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()
    `);
    if (!coords) return false;
    await sleep(200);
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: coords.x, y: coords.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: coords.x, y: coords.y, button: 'left', clickCount: 1 });
    return true;
  }

  async waitForHydration() {
    for (let i = 0; i < 40; i++) {
      const ready = await this.evaluate(`
        (() => {
          const emailInput = document.querySelector('input[type="email"]');
          const buttons = document.querySelectorAll('button');
          return document.readyState === 'complete' && !!emailInput && buttons.length >= 5;
        })()
      `);
      if (ready) {
        await sleep(1500); // Allow Next.js client hydration event listeners to attach
        return true;
      }
      await sleep(250);
    }
    return false;
  }
}

async function runBrowserLoginSuite() {
  console.log('========================================================================');
  console.log('🌐 RUNNING HEADLESS BROWSER END-TO-END LOGIN VERIFICATION SUITE');
  console.log('   Browser Binary:', CHROME_PATH);
  console.log('========================================================================\n');

  const os = require('os');
  const userDataDir = path.join(os.tmpdir(), `chrome_cdp_profile_${Date.now()}`);
  fs.mkdirSync(userDataDir, { recursive: true });

  const browserProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--headless=new',
    '--window-size=1440,1080',
    '--disable-extensions',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    'http://localhost:3000/login'
  ]);

  let cdp = null;

  try {
    let versionData = null;
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
        versionData = await res.json();
        break;
      } catch (e) {
        await sleep(500);
      }
    }

    assert(versionData && versionData.webSocketDebuggerUrl, 'CDP WebSocket URL must be available');
    console.log('✅ Chrome CDP Debugger connected successfully');

    const listRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
    const pages = await listRes.json();
    const loginPageTarget = pages.find((p) => p.type === 'page' && p.url.includes('localhost:3000')) || pages.find((p) => p.type === 'page');
    assert(loginPageTarget, 'Login page target must exist');

    cdp = new CDPClient(loginPageTarget.webSocketDebuggerUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Runtime.enable');

    console.log('✅ CDP session initialized on:', loginPageTarget.url);

    const networkRequests = [];
    const origOnMessage = cdp.ws.onmessage;
    cdp.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.method === 'Network.requestWillBeSent') {
        networkRequests.push({
          url: data.params.request.url,
          method: data.params.request.method,
          headers: data.params.request.headers
        });
      }
      origOnMessage(msg);
    };

    const rolesToTest = [
      {
        label: 'Tenant Admin',
        role: 'tenant_admin',
        email: 'admin.standard@demo-library.com',
        expectedUrl: '/dashboard'
      },
      {
        label: 'Librarian',
        role: 'librarian',
        email: 'librarian@demo-library.com',
        expectedUrl: '/dashboard'
      },
      {
        label: 'Assistant Librarian',
        role: 'assistant_librarian',
        email: 'assistant@demo-library.com',
        expectedUrl: '/dashboard'
      },
      {
        label: 'Member',
        role: 'member',
        email: 'member@demo-library.com',
        expectedUrl: '/dashboard'
      },
      {
        label: 'Guest',
        role: 'guest',
        email: 'guest@demo-library.com',
        expectedUrl: '/public-library'
      }
    ];

    for (const testRole of rolesToTest) {
      console.log(`\n--- TESTING BROWSER LOGIN: [${testRole.label}] ---`);

      // 1. Navigate to /login and wait for full React 18 hydration
      await cdp.send('Page.navigate', { url: 'http://localhost:3000/login' });
      await sleep(2000);
      const hydrated = await cdp.waitForHydration();
      assert(hydrated, 'React must be hydrated on /login');
      await cdp.evaluate(`localStorage.clear();`);

      // 2. Click demo button using genuine CDP mouse click
      let clicked = false;
      for (let attempt = 0; attempt < 15; attempt++) {
        clicked = await cdp.clickElement(`Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('${testRole.label}'))`);
        if (clicked) {
          await sleep(500);
          const checkEmail = await cdp.evaluate(`document.querySelector('input[type="email"]')?.value || ''`);
          if (checkEmail === testRole.email) break;
        }
        await sleep(500);
      }

      // 3. Verify form fields populated without auto-submitting
      const formState = await cdp.evaluate(`
        (() => {
          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          return {
            email: emailInput ? emailInput.value : '',
            hasPassword: passInput ? passInput.value.length > 0 : false,
            currentPath: window.location.pathname
          };
        })()
      `);

      assert.strictEqual(formState.email, testRole.email, `Email input must be prefilled with ${testRole.email}`);
      assert.strictEqual(formState.hasPassword, true, `Password input must be filled`);
      assert.strictEqual(formState.currentPath, '/login', `Must NOT auto-submit on demo button click (path remains /login)`);
      console.log(`  [PASS] Demo button populated email (${formState.email}) without auto-submitting`);

      // 4. Click 'Sign In to Workspace' button using real mouse click
      networkRequests.length = 0;
      const signClicked = await cdp.clickElement(`Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Sign In to Workspace'))`);
      assert(signClicked, 'Sign In to Workspace button must be clicked');

      // Wait for authentication and redirect with dynamic polling for Next.js dev route compilation
      let finalPath = '/login';
      for (let waitSec = 0; waitSec < 20; waitSec++) {
        await sleep(500);
        finalPath = await cdp.evaluate(`window.location.pathname`);
        if (finalPath === testRole.expectedUrl) break;
      }

      // 5. Verify network request URL
      const loginRequest = networkRequests.find((r) => r.url.includes('/auth/login'));
      assert(loginRequest, `Network request to /auth/login must have been triggered`);
      assert.strictEqual(loginRequest.url, 'http://localhost:5000/api/auth/login', `Exact login URL must be http://localhost:5000/api/auth/login`);
      console.log(`  [PASS] Verified exact network endpoint: ${loginRequest.url} (NO duplicate /api or trailing slash)`);

      // 6. Verify authentication state in localStorage and redirected URL
      const postLoginState = await cdp.evaluate(`
        (() => {
          const rawAuth = localStorage.getItem('libraricore_auth');
          const auth = rawAuth ? JSON.parse(rawAuth) : null;
          const bodyText = document.body.innerText;
          return {
            pathname: window.location.pathname,
            hasAuth: !!auth,
            userRole: auth?.user?.role || null,
            hasAccessToken: !!auth?.tokens?.accessToken,
            hasTimedOutMsg: bodyText.includes('signal timed out')
          };
        })()
      `);

      assert(postLoginState.hasAuth, `localStorage must contain valid authentication session`);
      assert(postLoginState.hasAccessToken, `Access token must be present in browser storage`);
      assert.strictEqual(postLoginState.userRole, testRole.role, `Stored user role must match ${testRole.role}`);
      assert.strictEqual(postLoginState.pathname, testRole.expectedUrl, `Browser must navigate to ${testRole.expectedUrl}`);
      assert.strictEqual(postLoginState.hasTimedOutMsg, false, `No 'signal timed out' message must appear in the UI`);

      console.log(`  [PASS] Auth state established in localStorage (Role: ${postLoginState.userRole})`);
      console.log(`  [PASS] Browser routed to workspace: ${postLoginState.pathname}`);
      console.log(`  [PASS] Zero "signal timed out" error messages displayed`);
    }

    // 7. Test Bad Credentials in Real Browser
    console.log(`\n--- TESTING BROWSER ERROR HANDLING: Invalid Credentials ---`);
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/login' });
    await sleep(2000);
    await cdp.waitForHydration();
    await cdp.evaluate(`localStorage.clear();`);

    await cdp.evaluate(`
      (() => {
        const setVal = (el, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const emailInput = document.querySelector('input[type="email"]');
        const passInput = document.querySelector('input[type="password"]');
        if (emailInput) setVal(emailInput, 'invalid@library.com');
        if (passInput) setVal(passInput, 'IncorrectPass123');
      })()
    `);

    await sleep(300);
    await cdp.clickElement(`Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Sign In to Workspace'))`);
    await sleep(2500);

    const errorState = await cdp.evaluate(`
      (() => {
        const bodyText = document.body.innerText;
        return {
          hasInvalidError: bodyText.includes('Invalid email or password'),
          hasTimedOutMsg: bodyText.includes('signal timed out'),
          bodySnippet: bodyText.slice(0, 300)
        };
      })()
    `);

    assert.strictEqual(errorState.hasInvalidError, true, `Clean error message 'Invalid email or password' must be displayed on screen`);
    assert.strictEqual(errorState.hasTimedOutMsg, false, `Must NOT show 'signal timed out' on 401 response`);
    console.log(`  [PASS] Real browser displayed clean user-friendly error: "Invalid email or password"`);

    console.log('\n========================================================================');
    console.log('🎉 ALL 5 BROWSER ROLE LOGINS & UI WORKSPACE CHECKS PASSED');
    console.log('========================================================================');
  } finally {
    if (cdp) cdp.close();
    browserProc.kill();
  }
}

runBrowserLoginSuite().catch((err) => {
  console.error('❌ BROWSER LOGIN TEST FAILED:', err);
  process.exit(1);
});
