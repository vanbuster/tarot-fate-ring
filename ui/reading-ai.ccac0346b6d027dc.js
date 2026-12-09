// The personal key exists only in this closure. Only DeepSeek's official endpoint receives it.
const readingAI = (() => {
  const personalEndpoint = "https://api.deepseek.com/chat/completions";
  let key = "";
  let currentRequest;
  let deviceOnly = false;
  const dialog = document.getElementById("aiDialog");
  const form = document.getElementById("aiForm");
  const keyInput = document.getElementById("aiKey");
  const submit = document.getElementById("aiConnect");
  const openers = document.querySelectorAll("[data-ai-settings]");

  function mode() {
    if (key) return "personal";
    return deviceOnly || staticEdition ? "offline" : "server";
  }

  function cancel() {
    currentRequest?.abort();
    currentRequest = null;
  }

  function setConnection(value, offline = false) {
    cancel();
    key = value;
    deviceOnly = offline;
    for (const button of openers) {
      button.textContent = key ? "个人 AI 已启用" : "AI 解牌设置";
    }
  }

  for (const button of openers) {
    button.addEventListener("click", () => {
      const connected = mode();
      document.getElementById("aiConnection").textContent = {
        personal: "正在使用个人 DeepSeek 账户。",
        offline: "当前使用设备上的牌义。",
        server: "当前使用本机配置的 DeepSeek 服务。"
      }[connected];
      document.getElementById("aiOffline").hidden = connected === "offline";
      document.getElementById("aiServer").hidden = staticEdition || connected === "server";
      submit.textContent = readingScreen.classList.contains("active") ? "启用并解读这组牌" : "启用个人 AI";
      keyInput.value = "";
      openToolDialog(dialog);
    });
  }
  document.getElementById("aiDismiss").addEventListener("click", () => closeToolDialog(dialog));
  dialog.addEventListener("cancel", event => { event.preventDefault(); closeToolDialog(dialog); });
  dialog.addEventListener("close", () => { if (!dialog.open) keyInput.value = ""; });
  function apply(value, offline) {
    setConnection(value, offline);
    keyInput.value = "";
    closeToolDialog(dialog);
    if (readingScreen.classList.contains("active") && selected.length) {
      readingSession++;
      if (aiBusy) readingHistory.pop(); // Drop the in-flight follow-up from the previous connection.
      aiBusy = false;
      loadCurrentReading();
    }
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (keyInput.value.trim()) apply(keyInput.value.trim(), false);
  });
  document.getElementById("aiOffline").addEventListener("click", () => apply("", true));
  document.getElementById("aiServer").addEventListener("click", () => apply("", false));
  window.addEventListener("pagehide", () => { keyInput.value = ""; setConnection("", deviceOnly); });

  async function request(context, shape) {
    const personal = mode() === "personal";
    const headers = { "Content-Type": "application/json" };
    if (personal) headers.Authorization = `Bearer ${key}`;
    const controller = new AbortController();
    currentRequest = controller;
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch(personal ? personalEndpoint : "/api/deepseek", {
        method: "POST", headers, signal: controller.signal,
        redirect: "error", credentials: "omit", referrerPolicy: "no-referrer",
        body: JSON.stringify({
          model: "deepseek-flash", thinking: {type: "disabled"}, stream: false,
          max_tokens: context.followUpQuestion ? 650 : 1800,
          response_format: {type: "json_object"},
          messages: [
            {role: "system", content: "用中文为用户解读塔罗。先回应问题，再把牌名、牌位、正逆位、牌与牌的关系连回用户现实，给出具体的自我观察或行动。面对追问请承接此前解读和对话。把趋势作为反思的线索，不断言他人的内心、疾病或未来。按给定 JSON 格式输出，按输入顺序每张牌各写一个 single 条目。"},
            {role: "user", content: JSON.stringify({...context, outputShape: shape})}
          ]
        })
      });
      if (!response.ok) {
        const messages = {
          401: personal ? "个人密钥无效，请在 AI 解牌设置中更换。" : "本机 AI 凭据未生效。",
          402: "DeepSeek 账户余额不足。",
          429: "DeepSeek 请求较频繁，请稍后再试。"
        };
        throw new Error(messages[response.status] || `DeepSeek 暂未完成解读（HTTP ${response.status}）。`);
      }
      const data = await response.json();
      return JSON.parse(data.choices?.[0]?.message?.content ?? "");
    } catch (error) {
      if (error.name === "AbortError") throw new Error("AI 请求已中断，可稍后重试。");
      if (error instanceof TypeError) throw new Error("暂时无法连接 DeepSeek，请检查网络。");
      if (error instanceof SyntaxError) throw new Error("AI 返回的解读不完整，可重新生成。");
      throw error;
    } finally {
      clearTimeout(timer);
      if (currentRequest === controller) currentRequest = null;
    }
  }

  return { mode, request, cancel };
})();
