// 켜져 있는 에뮬레이터나 기기에 디버그 앱을 설치하고, 오프라인에서 레슨이 열리는지 확인합니다.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const APP = "io.github.juny79.aiedu";
const APK = "android/app/build/outputs/apk/debug/app-debug.apk";
const LESSONS = ["AI는 어떻게 답을 만들까", "지저분한 글자 정리하기", "왜 내 문서를 찾아서 답하게 할까"];
const SHOTS = "screenshots";

const adb = (...args: string[]) => execFileSync("adb", args, { maxBuffer: 64 * 2 ** 20, timeout: 120_000 });
const shell = (command: string) => adb("shell", command).toString();

const ci = Boolean(process.env.GITHUB_ACTIONS);
const encode = (s: string) => s.replaceAll("%", "%25").replaceAll("\r", "").replaceAll("\n", "%0A");
const note = (message: string) => console.log(ci ? `::notice::${encode(message)}` : message);

type Node = { text: string; x: number; y: number; top: number };

/** 지금 화면에 보이는 글과 위치를 읽습니다. */
function visible(): Node[] {
  try {
    shell("rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml");
    const xml = shell("cat /sdcard/ui.xml");
    return [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
      const attr = (name: string) => new RegExp(` ${name}="([^"]*)"`).exec(node)?.[1] ?? "";
      const text = `${attr("text")} ${attr("content-desc")}`.trim();
      const b = /\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/.exec(attr("bounds"))?.slice(1).map(Number);
      return text && b ? [{ text, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, top: b[1] }] : [];
    });
  } catch {
    return []; // 화면이 바뀌는 중이면 읽지 못할 수 있어 다시 시도합니다.
  }
}

async function waitFor(text: string, seconds = 60): Promise<Node> {
  const end = Date.now() + seconds * 1000;
  let last: Node[] = [];
  while (Date.now() < end) {
    last = visible();
    const found = last.findLast((n) => n.text.includes(text));
    if (found) return found;
    await sleep(1000);
  }
  screenshot("failure");
  throw new Error(`"${text}"이(가) 화면에 없습니다. 보이는 글: ${last.map((n) => n.text).join(" / ").slice(0, 1500)}`);
}

function screenshot(name: string) {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(`${SHOTS}/${name}.png`, adb("exec-out", "screencap", "-p"));
}

async function launch() {
  shell(`am force-stop ${APP}`);
  shell(`am start -W -n ${APP}/.MainActivity`);
  return waitFor("지금 읽을 수 있는 레슨");
}

/** 디버그 앱의 WebView에서 자바스크립트를 실행합니다. */
async function evaluate(expression: string): Promise<unknown> {
  const pid = shell(`pidof ${APP}`).trim();
  adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
  const pages = (await (await fetch("http://127.0.0.1:9333/json")).json()) as { webSocketDebuggerUrl: string }[];
  const socket = new WebSocket(pages[0].webSocketDebuggerUrl);
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("WebView가 응답하지 않습니다")), 20_000);
      socket.onerror = () => reject(new Error("WebView에 연결하지 못했습니다"));
      socket.onopen = () =>
        socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
      socket.onmessage = (event) => {
        clearTimeout(timer);
        resolve(JSON.parse(String(event.data)).result?.result?.value);
      };
    });
  } finally {
    socket.close();
  }
}

try {
  adb("install", "-r", APK);
  shell("svc wifi disable; svc data disable");
  await sleep(3000);

  await launch();
  const brand = await waitFor("AI 교육 플랫폼");
  screenshot("home");
  const statusBar = Number(/statusBars[^\n]*?frame=\[\d+,\d+\]\[\d+,(\d+)\]/.exec(shell("dumpsys window"))?.[1]);
  const webview = /versionName=(\S+)/.exec(shell("dumpsys package com.android.webview com.google.android.webview"))?.[1];
  note(
    `Android ${shell("getprop ro.build.version.release").trim()}, WebView ${webview}, 화면 ${await evaluate("innerWidth+'x'+innerHeight")}. ` +
      `상태 표시줄 높이 ${statusBar}px, 앱 제목 위치 ${brand.top}px`,
  );

  for (const [i, title] of LESSONS.entries()) {
    if (i > 0) await launch();
    const link = await waitFor(title);
    shell(`input tap ${Math.round(link.x)} ${Math.round(link.y)}`);
    await waitFor("이 레슨의 목표");
    const [heading, fits] = (await evaluate(
      "[document.querySelector('h1').textContent, document.documentElement.scrollWidth <= innerWidth]",
    )) as [string, boolean];
    if (heading !== title) throw new Error(`"${title}"을 눌렀는데 "${heading}"이 열렸습니다`);
    if (!fits) throw new Error(`"${title}" 화면이 옆으로 넘칩니다`);
    screenshot(`lesson-${i + 1}`);
  }
  note(`오프라인에서 첫 화면의 레슨 ${LESSONS.length}개를 눌러 모두 열었습니다.`);

  // 아래 둘은 통과 조건이 아니라 앱을 만들 때 참고할 현재 동작입니다.
  shell("input keyevent KEYCODE_BACK");
  await sleep(3000);
  const inFront = shell("dumpsys activity activities").match(/topResumedActivity=.*/)?.[0].includes(APP);
  note(`레슨에서 뒤로 가기: ${inFront ? `앱 안에서 ${await evaluate("location.pathname")}로 이동` : "앱이 닫힘"}`);

  await launch();
  await evaluate("location.assign('/learn/c401-rag/01-why-rag/')");
  await sleep(5000);
  note(`레슨 주소를 바로 열었을 때 제목: ${await evaluate("document.querySelector('h1').textContent")}`);
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  console.error(ci ? `::error::${encode(message)}` : message);
  process.exitCode = 1;
}
