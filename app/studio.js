"use strict";
const studioLabels = {
  "Enter JSON variables, then focus the intended window. Review each input. Uncertain actions cannot be retried automatically.":
    [
      "JSON 변수를 입력한 뒤 대상 창을 선택하세요. 각 입력을 확인하세요. 불확실한 작업은 자동으로 재시도하지 않습니다.",
      "输入 JSON 变量，然后切换到目标窗口。请确认每次输入。结果不明的操作不会自动重试。",
      "輸入 JSON 變數，然後切換到目標視窗。請確認每次輸入。結果不明的操作不會自動重試。",
    ],
  "Demo browser captures navigation keys and supported clicks. Windows mode captures named clicks in one foreground window and stops when focus changes. No typed values or screenshots. Review every step.":
    [
      "브라우저 탐색 키와 지원되는 클릭을 기록합니다. Windows는 한 창에서만 버튼을 기록합니다. 입력값과 화면은 저장하지 않습니다. 각 단계를 확인하세요.",
      "演示浏览器记录导航键和支持的点击。Windows 模式仅记录单窗口按钮，切换即停止。不保存输入值或截图。请逐步检查。",
      "示範瀏覽器記錄導覽鍵與支援的點擊。Windows 模式僅記錄單一視窗按鈕，切換即停止。不儲存輸入值或截圖。請逐步檢查。",
    ],
  "Record Windows buttons instead · focus one app within 4 seconds": [
    "Windows 버튼 기록 · 4초 내에 앱을 선택하세요",
    "录制 Windows 按钮 · 请在 4 秒内切换到应用",
    "錄製 Windows 按鈕 · 請在 4 秒內切換到應用程式",
  ],
  "Check who can read this project. Their outputs may include these details. Choose a provider or Auto for each agent.":
    [
      "읽기를 허용할 에이전트를 선택하세요. 결과에 프로젝트 내용이 포함될 수 있습니다. 각 에이전트의 서비스를 선택하세요.",
      "勾选可读取项目的智能体。输出可能包含项目内容。请为每个智能体选择服务或自动。",
      "勾選可讀取專案的代理程式。輸出可能包含專案內容。請為每個代理程式選擇服務或自動。",
    ],
  "Planning → selected agents → Verification. Results pass to dependent agents. Background workers have no desktop tools.":
    [
      "계획 → 선택한 에이전트 → 검증. 다음 단계에 결과가 전달됩니다. 백그라운드에서는 데스크톱을 제어할 수 없습니다.",
      "规划 → 选定智能体 → 验证。后续任务接收前序结果。后台无桌面控制权限。",
      "規劃 → 選定代理程式 → 驗證。後續工作會收到前置結果。背景無桌面控制權限。",
    ],
  "USD · Set a conservative reserve per request. Unknown prices retain the reserve. Provider charges can exceed estimates.":
    [
      "USD · 요청별 예비 금액을 충분히 설정하세요. 비용이 불명확하면 금액을 유지합니다. 실제 요금은 예상보다 높을 수 있습니다.",
      "美元 · 请设置充足的单次预留额。价格未知时保留预留额，实际费用可能更高。",
      "美元 · 請設定充足的單次預留額。價格未知時會保留預留額，實際費用可能更高。",
    ],
  "Team text tasks only. Choose authorized models. Custom uses ascending priority. Local Only keeps requests on this device.":
    [
      "팀 텍스트 전용입니다. 모델을 승인하세요. 사용자 지정은 낮은 번호부터 선택하며 로컬 전용은 이 기기에서만 처리합니다.",
      "仅用于团队文本任务。选择授权模型。自定义按序号升序，本地模式只在此设备处理。",
      "僅用於團隊文字工作。選擇授權模型。自訂依序號升冪，本機模式僅在此裝置處理。",
    ],
  "Run one agent": ["단일 실행", "运行单个智能体", "執行單一代理程式"],
  Dashboard: ["대시보드", "仪表板", "儀表板"],
  "Watch & Learn": ["시연 학습", "演示学习", "示範學習"],
  Team: ["팀", "团队", "團隊"],
  Router: ["모델 선택", "模型路由", "模型路由"],
  "Start recording": ["녹화 시작", "开始录制", "開始錄製"],
  Pause: ["일시 정지", "暂停", "暫停"],
  Resume: ["다시 시작", "恢复", "繼續"],
  Retry: ["재시도", "重试", "重試"],
  "Save workflow": ["저장", "保存工作流", "儲存工作流程"],
  Duplicate: ["복제", "复制", "複製"],
  Delete: ["삭제", "删除", "刪除"],
  Replay: ["실행", "重放", "重播"],
  Schedule: ["예약", "定时", "排程"],
  "Run team": ["팀 실행", "运行团队", "執行團隊"],
  "Project memory": ["프로젝트 메모리", "项目记忆", "專案記憶"],
  "Save permissions": ["권한 저장", "保存权限", "儲存權限"],
  "Save routes": ["경로 저장", "保存路由", "儲存路由"],
  "Free Only": ["무료 전용", "仅免费", "僅免費"],
  "Lowest Cost": ["최저 비용", "最低费用", "最低費用"],
  Balanced: ["균형", "均衡", "平衡"],
  "Maximum Quality": ["최고 품질", "最高质量", "最高品質"],
  "Local Only": ["로컬 전용", "仅本地", "僅本機"],
  Custom: ["사용자 지정", "自定义", "自訂"],
  Daily: ["일간", "每日", "每日"],
  Weekly: ["주간", "每周", "每週"],
  Monthly: ["월간", "每月", "每月"],
  "Light / dark": ["테마", "切换主题", "切換主題"],
  Success: ["성공률", "成功率", "成功率"],
  Remaining: ["잔여", "剩余", "剩餘"],
  "Time saved": ["절약 시간", "节省时间", "節省時間"],
  "Model usage": ["모델 사용량", "模型使用量", "模型用量"],
  "Agent performance": ["에이전트 성과", "智能体表现", "代理程式表現"],
  Activity: ["활동", "活动", "活動"],
  Tasks: ["작업", "任务", "工作"],
  "Clear tasks": ["작업 지우기", "清除任务", "清除工作"],
  Confirm: ["확인", "确认", "確認"],
  running: ["실행 중", "运行中", "執行中"],
  queued: ["대기 중", "排队中", "排隊中"],
  completed: ["완료", "已完成", "已完成"],
  failed: ["실패", "失败", "失敗"],
  uncertain: ["확인 필요", "需检查", "需檢查"],
  paused: ["일시 정지", "已暂停", "已暫停"],
  interrupted: ["중단", "已中断", "已中斷"],
  cancelled: ["취소됨", "已取消", "已取消"],
  retrying: ["재시도 중", "重试中", "重試中"],
  "Recovery attempts": ["복구 시도", "恢复尝试", "復原嘗試"],
  Priority: ["우선순위", "优先级", "優先順序"],
  Parallel: ["병렬", "并行", "並行"],
  "Allow paid requests": ["유료 요청 허용", "允许付费请求", "允許付費請求"],
  "Daily limit": ["일일 한도", "每日限额", "每日限額"],
  "Monthly limit": ["월 한도", "每月限额", "每月限額"],
  "Per-call reserve": ["호출당 예약", "每次预留", "每次預留"],
  "Select agents": ["에이전트 선택", "选择智能体", "選擇代理程式"],
  Goal: ["목표", "目标", "目標"],
  Workflows: ["워크플로", "工作流", "工作流程"],
  "Review before resuming": ["재개 전 확인", "恢复前检查", "繼續前確認"],
  "I consent to recording navigation in the selected window": [
    "시연 창 탐색 기록에 동의합니다",
    "我同意记录演示窗口的导航操作",
    "我同意記錄示範視窗的導覽操作",
  ],
  "New workflow": ["새 워크플로", "新工作流", "新增工作流程"],
  "Use draft": ["초안 사용", "使用草稿", "使用草稿"],
  "Estimated manual minutes": [
    "예상 수동 시간(분)",
    "预计手动分钟数",
    "預估手動分鐘數",
  ],
  "Export unencrypted activity": [
    "암호화되지 않은 활동 내보내기",
    "导出未加密活动",
    "匯出未加密活動",
  ],
};
const studio = (op, data = {}) => act("automation", { op, data });
const checked = (name, yes) => {
  const [input, label] = check(name, yes);
  return { input, label };
};
const numberField = (label, value, max = 1000) => {
  const input = field(t(label), String(value));
  input.type = "number";
  input.min = "0";
  input.max = String(max);
  input.step = "any";
  return { input, label: el("label", t(label), input) };
};
function confirmAction(label, fn) {
  const b = button(label, () => {
    b.replaceWith(button("Confirm", fn, "danger"));
  });
  return b;
}
let period = 7,
  chosenDay = "",
  expanded = new Set(),
  metricStamp = "";
const money = (n) => "$" + Number(n).toFixed(4);
function dashboard() {
  const container = el("div");
  container.id = "metrics";
  article.append(
    line(
      ...[
        [1, "Daily"],
        [7, "Weekly"],
        [30, "Monthly"],
      ].map(([n, k]) =>
        button(
          k,
          () => {
            period = n;
            chosenDay = "";
            dashboardRefresh();
          },
          period === n ? "active" : "",
        ),
      ),
      button("Light / dark", () => studio("theme")),
    ),
    container,
  );
  metricStamp = "";
  updateMetrics();
}
function dashboardRefresh() {
  article.replaceChildren();
  dashboard();
}
function updateMetrics() {
  const d = state.automation,
    root = $("#metrics");
  if (!d || !root) return;
  const stamp = JSON.stringify([
    d.events.at(-1),
    d.tasks.length,
    d.spent,
    d.usage.length,
    d.fault,
    d.theme,
    d.policy,
    chosenDay,
    period,
  ]);
  if (stamp === metricStamp) return;
  metricStamp = stamp;
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);
  const keys = Array.from({ length: period }, (_, i) =>
    day(Date.now() - 86400000 * (period - i - 1)),
  );
  const matches = (r) =>
    chosenDay ? day(r.at) === chosenDay : keys.includes(day(r.at));
  const tasks = d.tasks.filter(matches),
    usage = d.usage.filter(matches);
  const count = (s) => tasks.filter((a) => a.status === s).length;
  const completed = count("completed"),
    failed = count("failed") + count("uncertain"),
    total = completed + failed;
  const metrics = el("div");
  metrics.className = "metrics";
  const saved = tasks
    .filter((x) => x.baseline && x.finished)
    .reduce(
      (n, x) => n + Math.max(0, x.baseline - (x.finished - x.start) / 60000),
      0,
    );
  for (const [name, value] of [
    ["running", count("running") + count("retrying")],
    ["queued", count("queued")],
    ["completed", completed],
    ["failed", failed],
    ["Success", total ? Math.round((100 * completed) / total) + "%" : "—"],
    [
      "Time saved",
      tasks.some((x) => x.baseline && x.finished)
        ? "≈ " + saved.toFixed(1) + " min"
        : "—",
    ],
    [
      "Recovery attempts",
      d.events.filter((x) => matches(x) && x.what.startsWith("recovery"))
        .length,
    ],
  ]) {
    metrics.append(
      el("section", el("small", t(name)), el("strong", String(value))),
    );
  }
  const counts = keys.map((k) => d.tasks.filter((x) => day(x.at) === k).length),
    peak = Math.max(1, ...counts);
  const plot = el("div");
  plot.className = "plot";
  keys.forEach((k, i) => {
    const b = button("", () => {
      chosenDay = chosenDay === k ? "" : k;
      updateMetrics();
    });
    b.style.height = Math.max(5, (100 * counts[i]) / peak) + "%";
    b.title = k + " · " + counts[i];
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", String(k === chosenDay));
    plot.append(b);
  });
  const stats = card(
    "Model usage",
    p(
      t("Daily") +
        " " +
        money(d.spent.day) +
        " · " +
        t("Remaining") +
        " " +
        money(Math.max(0, d.policy.day - d.spent.day)) +
        "\n" +
        t("Monthly") +
        " " +
        money(d.spent.month) +
        " · " +
        t("Remaining") +
        " " +
        money(Math.max(0, d.policy.month - d.spent.month)),
    ),
  );
  for (const model of new Set(usage.map((u) => u.provider + " / " + u.model))) {
    const rows = usage.filter((u) => u.provider + " / " + u.model === model);
    stats.append(
      p(
        model +
          " · " +
          rows.length +
          " × · " +
          (rows.some((r) => r.tokens != null)
            ? rows.reduce((v, r) => v + (r.tokens || 0), 0)
            : "—") +
          " tokens · " +
          money(rows.reduce((v, r) => v + r.cost, 0)) +
          (rows.some((r) => r.reserved) ? " *" : ""),
      ),
    );
  }
  stats.append(el("small", "UTC · * includes reservations · team routes only"));
  const agents = card("Agent performance");
  for (const a of new Set(tasks.map((x) => x.agent))) {
    const group = tasks.filter((x) => x.agent === a);
    agents.append(
      p(
        a +
          " · " +
          group.filter((x) => x.status === "completed").length +
          "/" +
          group.length +
          " " +
          t("completed") +
          " · " +
          group.filter((x) => ["running", "retrying"].includes(x.status))
            .length +
          " " +
          t("running"),
      ),
    );
  }
  const list = card(
    "Tasks",
    line(
      button("Pause", () => studio("pause")),
      confirmAction("Resume", () => studio("resume")),
      button("Stop", () => studio("stop"), "danger"),
    ),
  );
  for (const job of [...tasks].reverse()) {
    const controls = line();
    const send = (op) => studio(op, { id: job.id });
    if (["queued", "running", "retrying"].includes(job.status))
      controls.append(button("Pause", () => send("pause")));
    if (["paused", "interrupted"].includes(job.status))
      controls.append(confirmAction("Resume", () => send("resume")));
    if (job.status === "failed" && !job.flow)
      controls.append(confirmAction("Retry", () => send("retry")));
    if (!["cancelled", "completed", "uncertain"].includes(job.status))
      controls.append(button("Stop", () => send("stop"), "danger"));
    const progress = job.deps.filter((k) =>
      d.tasks.some((x) => x.id === k && x.status === "completed"),
    ).length;
    const details = el(
      "details",
      el(
        "summary",
        job.agent + " · " + t(job.status) + " · " + job.prompt.slice(0, 54),
      ),
      el(
        "small",
        new Date(job.at).toLocaleString() +
          " · " +
          t("Priority") +
          " " +
          job.priority +
          " · " +
          progress +
          "/" +
          job.deps.length,
      ),
      p(job.prompt),
      p(
        [job.route, job.reason, job.error, job.result]
          .filter(Boolean)
          .join("\n"),
      ),
      controls,
    );
    details.open = expanded.has(job.id);
    details.ontoggle = () => {
      if (details.isConnected) {
        if (details.open) expanded.add(job.id);
        else expanded.delete(job.id);
      }
    };
    list.append(details);
  }
  root.replaceChildren(
    metrics,
    card("Activity", p(chosenDay || keys[0] + " — " + keys.at(-1)), plot),
    list,
    agents,
    stats,
    card(
      "Activity",
      ...d.events
        .filter(matches)
        .slice(-25)
        .reverse()
        .map((e) =>
          p(
            new Date(e.at).toLocaleTimeString() +
              " · " +
              e.agent +
              " · " +
              t(e.what),
          ),
        ),
    ),
  );
  if (d.fault) root.prepend(p(d.fault));
  root.append(
    card(
      "Export unencrypted activity",
      line(
        button("CSV", () => studio("export", { csv: true })),
        button("JSON", () => studio("export")),
        confirmAction("Clear tasks", () => studio("clear")),
      ),
    ),
  );
}
function routerPage() {
  const d = state.automation,
    s = d.policy;
  const mode = select(
    [
      "Free Only",
      "Lowest Cost",
      "Balanced",
      "Maximum Quality",
      "Local Only",
      "Custom",
    ].map((x) => [x, x]),
    s.mode,
  );
  const allow = checked("Allow paid requests", s.paid);
  const day = numberField("Daily limit", s.day),
    month = numberField("Monthly limit", s.month, 10000),
    reserve = numberField("Per-call reserve", s.reserve, 100),
    retries = numberField("Recovery attempts", s.retries, 5);
  const rows = d.catalog.map((r, i) => {
    const k = r.id + "/" + r.model,
      index = s.allowed.indexOf(k);
    const c = checked(k + " · " + (r.free ? "Free" : "Paid"), index !== -1);
    const order = numberField("Priority", index < 0 ? i + 1 : index + 1, 50);
    return { c, k, order };
  });
  article.append(
    card(
      "Router",
      p(
        t(
          "Team text tasks only. Choose authorized models. Custom uses ascending priority. Local Only keeps requests on this device.",
        ),
      ),
      mode,
      ...rows.map((r) => line(r.c.label, r.order.label)),
      allow.label,
      p(
        t(
          "USD · Set a conservative reserve per request. Unknown prices retain the reserve. Provider charges can exceed estimates.",
        ),
      ),
      line(day.label, month.label, reserve.label, retries.label),
      button(
        "Save routes",
        () =>
          studio("settings", {
            mode: mode.value,
            allowed: rows
              .filter((r) => r.c.input.checked)
              .sort((a, b) => +a.order.input.value - b.order.input.value)
              .map((r) => r.k),
            paid: allow.input.checked,
            reserve: +reserve.input.value,
            day: +day.input.value,
            month: +month.input.value,
            retries: +retries.input.value,
          }),
        "primary",
      ),
    ),
  );
}
function teamPage() {
  const d = state.automation;
  const goal = field("Goal", "", true),
    priority = numberField("Priority", 2, 5),
    minutes = numberField("Estimated manual minutes", 0, 1440),
    parallel = checked("Parallel", true);
  const shared = field("Project memory", d.shared, true);
  const members = state.agents.map((a) => ({
    a,
    work: checked(a.name, ["Research", "Writing"].includes(a.role)),
    read: checked(a.name, d.readers.includes(a.id)),
    pin: select(
      [["", "Auto"], ...d.catalog.map((r) => [r.id, r.id + " / " + r.model])],
      d.pins[a.id] || "",
    ),
  }));
  const agentPick = select(
    state.agents.map((a) => [a.id, a.name]),
    state.active || state.agents[0].id,
  );
  article.append(
    card(
      "Select agents",
      p(
        t(
          "Planning → selected agents → Verification. Results pass to dependent agents. Background workers have no desktop tools.",
        ),
      ),
      goal,
      line(...members.map((m) => m.work.label)),
      parallel.label,
      line(priority.label, minutes.label),
      el(
        "div",
        agentPick,
        button("Run one agent", async () => {
          await studio("single", {
            agent: agentPick.value,
            prompt: goal.value,
            priority: +priority.input.value,
          });
          tab = "Dashboard";
          render();
        }),
      ),
      button(
        "Run team",
        async () => {
          await studio("team", {
            prompt: goal.value,
            agents: members
              .filter((m) => m.work.input.checked)
              .map((m) => m.a.id),
            parallel: parallel.input.checked,
            priority: +priority.input.value,
            minutes: +minutes.input.value,
          });
          tab = "Dashboard";
          render();
        },
        "primary",
      ),
    ),
    card(
      "Project memory",
      shared,
      p(
        t(
          "Check who can read this project. Their outputs may include these details. Choose a provider or Auto for each agent.",
        ),
      ),
      ...members.map((m) => el("div", m.read.label, m.pin)),
      button(
        "Save permissions",
        () =>
          studio("project", {
            shared: shared.value,
            readers: members
              .filter((m) => m.read.input.checked)
              .map((m) => m.a.id),
            pins: Object.fromEntries(members.map((m) => [m.a.id, m.pin.value])),
          }),
        "primary",
      ),
    ),
  );
}
let flowKey = "";
function workflowPage() {
  const d = state.automation,
    rec = d.record;
  const url = field("https://"),
    consent = checked(
      "I consent to recording navigation in the selected window",
      false,
    );
  const native = checked(
    "Record Windows buttons instead · focus one app within 4 seconds",
    false,
  );
  const recControls =
    rec.state === "idle"
      ? [
          url,
          rec.native ? native.label : null,
          consent.label,
          button(
            "Start recording",
            () =>
              studio("record", {
                url: url.value,
                consent: consent.input.checked,
                native: !!rec.native && native.input.checked,
              }),
            "primary",
          ),
        ]
      : [
          line(
            button(rec.state === "paused" ? "Resume" : "Pause", () =>
              studio(rec.state === "paused" ? "continue" : "hold"),
            ),
            button("Stop", () => studio("end"), "danger"),
          ),
        ];
  const pick = select(
    [["", "New workflow"], ...d.flows.map((f) => [f.id, f.name])],
    flowKey,
  );
  pick.onchange = () => {
    flowKey = pick.value;
    render();
  };
  const flow = d.flows.find((f) => f.id === flowKey);
  const name = field("Name", flow?.name || "");
  const source = field(
    "click Next\nexpect Options\ndelay 800\nrepeat 2 press tab\ntype {{query}}",
    flow?.source || "",
    true,
  );
  source.className = "flowSource";
  const when = field("daily at 09:00");
  const inputs = field('{"query":"example"}', "{}", true);
  const draft = button("Use draft", () => {
    source.value = rec.lines.join("\n");
  });
  const save = async (duplicate) => {
    const title = duplicate ? name.value + " copy" : name.value;
    await studio("saveFlow", {
      id: duplicate ? null : flow?.id,
      name: title,
      source: source.value,
    });
    flowKey =
      state.automation.flows.find((f) => f.name === title.trim())?.id || "";
    render();
  };
  const unchanged = () => {
    if (source.value !== flow.source || name.value !== flow.name)
      throw Error(t("Save workflow"));
  };
  article.append(
    card(
      "Watch & Learn",
      p(
        t(
          "Demo browser captures navigation keys and supported clicks. Windows mode captures named clicks in one foreground window and stops when focus changes. No typed values or screenshots. Review every step.",
        ),
      ),
      ...recControls,
      p(rec.lines.join("\n")),
      draft,
    ),
    card(
      "Workflows",
      pick,
      name,
      source,
      line(
        button("Save workflow", () => save(false), "primary"),
        button("Duplicate", () => save(true)),
        flow
          ? confirmAction("Delete", async () => {
              await studio("deleteFlow", { id: flow.id });
              flowKey = "";
              render();
            })
          : null,
      ),
    ),
  );
  if (flow)
    article.append(
      card(
        "Replay",
        p(
          t(
            "Enter JSON variables, then focus the intended window. Review each input. Uncertain actions cannot be retried automatically.",
          ),
        ),
        inputs,
        button(
          "Replay",
          async () => {
            unchanged();
            await studio("replay", {
              id: flow.id,
              inputs: JSON.parse(inputs.value),
            });
          },
          "primary",
        ),
        when,
        button("Schedule", async () => {
          unchanged();
          await studio("schedule", { id: flow.id, when: when.value });
          error.textContent = "Saved · Settings → Tasks";
        }),
      ),
    );
}
