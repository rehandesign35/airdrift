"use strict";
const mobile = location.protocol === "https:";
const $ = (s) => document.querySelector(s);
const article = $("article"),
  error = $("#error"),
  nav = $("nav");
let notifications,
  state,
  session = "",
  tab = mobile ? "Control" : "Dashboard",
  query = "",
  watch = "",
  loading = false;
const labels = {
  ...studioLabels,
  Agents: ["에이전트", "智能体", "代理程式"],
  History: ["기록", "历史记录", "歷程記錄"],
  Cases: ["지원 사례", "客服工单", "客服案件"],
  Phone: ["휴대폰", "手机", "手機"],
  "Backup AI": ["백업 AI", "备用 AI", "備用 AI"],
  Control: ["제어", "控制", "控制"],
  Stop: ["중지", "停止", "停止"],
  "New agent": ["새 에이전트", "新建智能体", "新增代理程式"],
  "Save and activate": ["저장 및 활성화", "保存并启用", "儲存並啟用"],
  "Open Chrome": ["Chrome 열기", "打开 Chrome", "開啟 Chrome"],
  "No agent": ["사용 안 함", "不使用智能体", "停用代理程式"],
  "Add note": ["메모 추가", "添加笔记", "新增筆記"],
  Remove: ["삭제", "移除", "移除"],
  Search: ["검색", "搜索", "搜尋"],
  "Clear history": ["기록 삭제", "清空历史记录", "清除歷程記錄"],
  "Save history": ["기록 저장", "保存历史记录", "儲存歷程記錄"],
  "Pair phone": ["휴대폰 연결", "配对手机", "配對手機"],
  Disconnect: ["연결 해제", "断开连接", "中斷連線"],
  "Read current case": ["현재 사례 읽기", "读取当前工单", "讀取目前案件"],
  "Approve plan": ["계획 승인", "批准方案", "核准方案"],
  Change: ["변경", "修改", "修改"],
  Skip: ["건너뛰기", "跳过", "略過"],
  Allow: ["허용", "允许", "允許"],
  Send: ["보내기", "发送", "傳送"],
  Screenshot: ["스크린샷", "屏幕截图", "螢幕截圖"],
  Instructions: ["지침", "指令", "指令"],
  Name: ["이름", "名称", "名稱"],
  Notes: ["메모", "笔记", "筆記"],
  "Approval level": ["승인 수준", "审批级别", "核准層級"],
  "Every action": ["모든 작업", "每一步", "每一步"],
  "Sensitive actions": ["민감한 작업", "敏感操作", "敏感操作"],
  "Full · send without asking": [
    "전송 자동 승인",
    "自动批准发送",
    "自動核准傳送",
  ],
  "Learn short notes": ["짧은 메모 학습", "学习简短笔记", "學習簡短筆記"],
  Approve: ["승인", "批准", "核准"],
  "Save limit": ["한도 저장", "保存限额", "儲存限額"],
  Off: ["끄기", "关闭", "關閉"],
  Reply: ["답변", "回复", "回覆"],
  Facts: ["사실", "事实", "事實"],
  Steps: ["단계", "步骤", "步驟"],
  Ready: ["준비됨", "就绪", "就緒"],
  Working: ["작업 중", "处理中", "處理中"],
};
function t(text) {
  const lang = state?.language || navigator.language;
  const n = /^ko/i.test(lang)
    ? 0
    : /^zh/i.test(lang)
      ? /tw|hant|hk/i.test(lang)
        ? 2
        : 1
      : -1;
  return Object.hasOwn(labels, text) ? labels[text][n] || text : text;
}
function el(tag, ...items) {
  const node = document.createElement(tag);
  node.append(...items.filter((x) => x != null));
  return node;
}
const line = (...nodes) => {
  const l = el("div", ...nodes);
  l.className = "line";
  return l;
};
const p = (text) => el("p", text);
const card = (title, ...items) => el("section", el("h3", t(title)), ...items);
const field = (placeholder = "", value = "", area = false) => {
  const input = el(area ? "textarea" : "input");
  input.placeholder = t(placeholder);
  input.value = value;
  input.setAttribute("aria-label", t(placeholder) || "Input");
  return input;
};
const check = (text, checked) => {
  const input = el("input");
  input.type = "checkbox";
  input.checked = checked;
  return [input, el("label", input, " " + t(text))];
};
function select(items, current) {
  const node = el("select");
  for (const [key, text] of items) {
    const opt = el("option", t(text));
    opt.value = key;
    node.append(opt);
  }
  node.value = current;
  return node;
}
async function api(action, value) {
  if (!mobile) return window.workspace.invoke(action, value);
  const response = await fetch("/control", {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session,
    },
    body: JSON.stringify({ action, value }),
  });
  const data = await response.json();
  if (response.status === 401) {
    session = "";
    pair();
  }
  if (!response.ok) throw Error(data.error || "Connection lost");
  return data;
}
function fail(e) {
  error.textContent = e.message;
  error.scrollIntoView();
}
function button(text, fn, style = "") {
  const b = el("button", t(text));
  b.className = style;
  b.onclick = async () => {
    b.disabled = true;
    error.textContent = "";
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
async function act(action, value) {
  await api(action, value);
  await refresh(true);
}
function pair() {
  nav.replaceChildren();
  $("#question").replaceChildren();
  $("#status").textContent = "";
  const key = field("Desktop pairing code");
  key.autocomplete = "off";
  key.type = "password";
  article.replaceChildren(
    card(
      "Pair phone",
      p("Use the code shown in Airdrift on your computer."),
      key,
      button(
        "Pair phone",
        async () => {
          session = (await api("pair", key.value.trim())).session;
          key.value = "";
          await refresh(true);
        },
        "primary",
      ),
    ),
  );
}
function edit(a = {}) {
  const name = field("Name", a.name),
    instructions = field("Instructions", a.instructions, true);
  const level = select(
    [
      ["all", "Every action"],
      ["matters", "Sensitive actions"],
      ["full", "Full · send without asking"],
    ],
    a.level || "matters",
  );
  const [learn, label] = check("Learn short notes", a.learn);
  const note = field("Notes");
  article.append(
    card(
      a.name || "New agent",
      name,
      instructions,
      el("label", t("Approval level"), level),
      p(
        "Full permits sending and submitting. Payments, refunds, deletion, program launches, terms and recording still require review.",
      ),
      label,
      p(
        "Instructions and notes go to your selected AI. Keep passwords and sensitive customer details out.",
      ),
      line(
        button(
          "Save and activate",
          () =>
            act("save", {
              id: a.id,
              name: name.value,
              instructions: instructions.value,
              level: level.value,
              learn: learn.checked,
            }),
          "primary",
        ),
        a.id ? button("Open Chrome", () => api("chrome")) : null,
      ),
    ),
  );
  if (a.id)
    article.append(
      card(
        "Notes",
        note,
        button("Add note", () => act("note", { id: a.id, text: note.value })),
        ...a.notes.map((text, index) =>
          line(
            p(text),
            button("Remove", () => act("forget", { id: a.id, index, text })),
          ),
        ),
      ),
    );
}
function agents() {
  const pick = select(
    [["", "No agent"], ...state.agents.map((a) => [a.id, a.name])],
    state.active,
  );
  pick.onchange = () => act("select", { id: pick.value }).catch(fail);
  article.append(
    card(
      "Agents",
      pick,
      button("New agent", () => {
        article.replaceChildren();
        edit();
      }),
    ),
  );
  const current = state.agents.find((a) => a.id === state.active);
  if (current) edit(current);
  else
    article.append(
      p(
        "Select Jobs or Support to activate its instructions, notes and Chrome profile. Only one agent runs at a time.",
      ),
    );
}
function showHistory() {
  const q = field("Search", query);
  const [enabled, label] = check("Save history", state.history);
  enabled.onchange = () =>
    act("history", { enabled: enabled.checked }).catch(fail);
  const clear = button(
    "Clear history",
    () => {
      clear.replaceWith(button("Confirm clear", () => act("clear"), "danger"));
    },
    "danger",
  );
  article.append(
    card(
      "History",
      label,
      p(
        "Encrypted on this computer. Up to 500 text exchanges, newest 100 matches shown. No screen images.",
      ),
      q,
      line(
        button(
          "Search",
          () => {
            query = q.value;
            return refresh(true);
          },
          "primary",
        ),
        clear,
      ),
    ),
  );
  q.onkeydown = (e) => {
    if (e.key === "Enter") {
      query = q.value;
      refresh(true).catch(fail);
    }
  };
  for (const row of state.entries)
    article.append(
      card(
        row.agent || "Airdrift",
        el("small", new Date(row.at).toLocaleString()),
        p(row.input),
        el("hr"),
        p(row.answer),
      ),
    );
}
function cases() {
  const { phase, id, plan, reason } = state.cases;
  const text = field("Case instructions or changes", "", true);
  if (!state.agent) {
    article.append(p("Select Support in Agents first."));
    return;
  }
  if (phase === "review") {
    article.append(
      card(
        plan.case,
        el("h3", t("Facts")),
        p(plan.facts),
        el("h3", t("Reply")),
        p(plan.reply),
        el("h3", t("Steps")),
        p(plan.steps),
        text,
        line(
          button("Approve plan", () => act("approve", id), "primary"),
          button("Change", () => act("revise", { id, text: text.value })),
          button("Skip", () => act("skip", id)),
        ),
      ),
    );
  } else
    article.append(
      card(
        "Cases",
        p(reason || phase),
        p(
          "Open the conversation on the desktop. Review facts, reply and next steps before execution.",
        ),
        text,
        button(
          "Read current case",
          () => act("case", { text: text.value }),
          "primary",
        ),
      ),
    );
}
function phone() {
  const s = state.phone;
  article.append(
    card(
      "Phone",
      p(
        "Use Tailscale Serve on this computer. Run the command below, then open the private HTTPS address on your phone. Anyone you pair can see your screen, give commands and answer approvals. Never use Funnel.",
      ),
      el("code", "tailscale serve --https=8443 http://127.0.0.1:" + s.port),
      p(
        "Keep that terminal open. Pairing expires in 5 minutes. Sessions end on lock, disconnect or after 8 hours.",
      ),
      s.paired ? p("Phone connected") : null,
      s.code ? el("code", s.code) : null,
      line(
        button("Pair phone", () => act("pair"), "primary"),
        s.enabled
          ? button("Disconnect", () => act("disconnect"), "danger")
          : null,
      ),
    ),
  );
}
function backup() {
  const cap = select(
    [
      [0, "Off"],
      [2, "$2"],
      [5, "$5"],
      [10, "$10"],
    ],
    state.cap,
  );
  article.append(
    card(
      "Backup AI",
      p(
        "Google normal mode retries minute limits. After a daily limit, allow DeepSeek Flash to receive the request, conversation and screen. Requires a saved DeepSeek key.",
      ),
      p(state.backupReady ? "DeepSeek key saved" : "No DeepSeek key saved"),
      p("This UTC month, including reservations: $" + state.spent.toFixed(5)),
      p(
        "Airdrift reserves $0.31 per call and uses reported costs when available. Token-only responses use peak rates. Unknown costs keep the reservation. This app limit does not cover usage outside backup mode.",
      ),
      cap,
      button(
        "Save limit",
        () => act("cap", { cap: Number(cap.value) }),
        "primary",
      ),
    ),
  );
}
function control() {
  const input = field("Ask Airdrift", "", true),
    picture = el("img");
  article.append(
    card(
      "Control",
      input,
      line(
        button("Send", () => act("ask", input.value), "primary"),
        button("Screenshot", async () => {
          picture.src = (await api("screen")).image;
        }),
        mobile && "Notification" in window && "serviceWorker" in navigator
          ? button("Notifications", async () => {
              if ((await Notification.requestPermission()) === "granted") {
                await navigator.serviceWorker.register("/notify.js");
                notifications = await navigator.serviceWorker.ready;
                await notifications.showNotification("Airdrift", {
                  body: "Notifications on while paired",
                  tag: "airdrift-review",
                });
              }
            })
          : null,
      ),
      picture,
      p(state.last),
    ),
  );
}
function render() {
  nav.replaceChildren();
  article.replaceChildren();
  for (const page of mobile
    ? ["Control", "Cases"]
    : [
        "Dashboard",
        "Watch & Learn",
        "Team",
        "Router",
        "Agents",
        "Cases",
        "History",
        "Phone",
        "Backup AI",
      ]) {
    nav.append(
      button(
        page,
        () => {
          tab = page;
          return refresh(true);
        },
        tab === page ? "active" : "",
      ),
    );
  }
  if (state.locked) {
    article.append(p("Encrypted workspace unavailable."));
    return;
  }
  if (state.fault) article.append(p(state.fault));
  ({
    Dashboard: dashboard,
    Team: teamPage,
    Router: routerPage,
    "Watch & Learn": workflowPage,
    Agents: agents,
    History: showHistory,
    Cases: cases,
    Phone: phone,
    "Backup AI": backup,
    Control: control,
  })[tab]();
}
let revision = 0;
async function refresh(force = false) {
  if (mobile && !session) return;
  const own = ++revision;
  const next = await api("state", query);
  if (own !== revision) return;
  const changed =
    next.cases.id !== state?.cases.id ||
    next.cases.phase !== state?.cases.phase;
  const redraw =
    force ||
    !state ||
    changed ||
    next.last !== state.last ||
    next.automation?.record.state !== state.automation?.record.state ||
    next.phone?.paired !== state.phone?.paired ||
    next.phone?.code !== state.phone?.code;
  state = next;
  document.body.classList.toggle("light", state.automation?.theme === "light");
  if (changed && ["review", "stopped"].includes(state.cases.phase))
    tab = "Cases";
  $("#status").textContent =
    (state.agent || "") + " · " + t(state.busy ? "Working" : "Ready");
  $("#stop").textContent = t("Stop");
  const q = state.question;
  const fresh = q && watch !== q.id;
  if (watch !== q?.id) {
    watch = q?.id;
    const box = $("#question");
    box.replaceChildren();
    if (q) {
      const image = el("img");
      if (q.picture) image.src = q.picture;
      box.append(
        card(
          q.title,
          p(q.details),
          q.picture ? image : null,
          line(
            button(
              "Allow",
              () => act("decision", { id: q.id, allow: true }),
              "primary",
            ),
            button("Skip", () => act("decision", { id: q.id, allow: false })),
            mobile
              ? button("Change", async () => {
                  await act("stop");
                  tab = "Control";
                  render();
                })
              : null,
          ),
        ),
      );
      box.scrollIntoView();
    }
  }
  if (
    notifications &&
    (fresh || (changed && state.cases.phase === "review")) &&
    document.hidden
  ) {
    try {
      await notifications.showNotification("Airdrift", {
        body: "Review requested",
        tag: "airdrift-review",
      });
    } catch {}
  }
  if (redraw) render();
  else if (!mobile && tab === "Dashboard") updateMetrics();
  if (!mobile && state.automation?.record.state === "recording")
    $("#status").textContent =
      "● REC · " + state.automation.record.lines.length;
}
$("#stop").onclick = () => act("stop").catch(fail);
if (mobile) pair();
else refresh(true).catch(fail);
setInterval(async () => {
  if (loading || (mobile && !session)) return;
  loading = true;
  try {
    await refresh();
  } catch (e) {
    fail(e);
  } finally {
    loading = false;
  }
}, 1400);
