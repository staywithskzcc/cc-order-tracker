document.addEventListener("DOMContentLoaded", () => {
  const SPREADSHEET_ID = "1tdpM1QqVYRb9mFNOSG2Ef8GeKVDlfQ-WaHNTQVpmkzI";
  const GAS_URL = "https://script.google.com/macros/s/AKfycbwnHc1U2AZ4ttfR3JThMhUHvc-2hGuA0u_Y742y7Tte2TYcVEaFrKcnYKWphDm2PG5TUg/exec";

  // ⚠️ 請確認下方引號內為你固定的「7-11 賣貨便賣場網址」
  const MYSHIP_URL = "https://myship.7-11.com.tw/general/detail/GM2605189506557";

  const SUMMARY_SHEET = "總團務狀態";
  const FAQ_SHEET = "FAQ&注意事項";
  const CHANNEL_SHEET = "特典&通路狀態";
  const ORDER_ITEMS_SHEET = "上架商品";

  const CHIP_COLOR_MAP = {
    "銀行轉帳-國泰": { bg: "#418167", text: "#bfe3c6" },
    "銀行轉帳-中信": { bg: "#a5494c", text: "#f1b7af" },
    "銀行轉帳-台新": { bg: "#fcd97c", text: "#856b36" },
    "銀行轉帳-Line Bank": { bg: "#4572a7", text: "#aacfea" },
    "銀行轉帳-玉山": { bg: "#e6cef2", text: "#7b5aa6" },
    "iPass money": { bg: "#8f8f8f", text: "#f2f2f2" },
    "國泰無卡": { bg: "#84d0b4", text: "#2f7f64" },
    "中信無卡": { bg: "#d5928b", text: "#8f2f32" },
    "台新無卡": { bg: "#ffe4a2", text: "#856b36" },
    "貨到付款": { bg: "#fbcaaf", text: "#8d522b" },
    "未匯款": { bg: "#fecfc8", text: "#a12524" },
    "已收到款項": { bg: "#d5ecc1", text: "#4f8f63" },
    "-": { bg: "#ffe4a2", text: "#856b36" },
    "待官方出貨": { bg: "#fecfc8", text: "#a12524" },
    "官方已出貨": { bg: "#d8d8fc", text: "#5b21b6" },
    "已抵達集運": { bg: "#ffe4a2", text: "#856b36" },
    "已申請配送回台": { bg: "#e6cef2", text: "#7b5aa6" },
    "📦可下單": { bg: "#c1e1f1", text: "#1d4ed8" },
    "可下單": { bg: "#c1e1f1", text: "#1d4ed8" },
    "✅CC出貨完畢": { bg: "#fbcaaf", text: "#8d522b" },
    "CC出貨完畢": { bg: "#fbcaaf", text: "#8d522b" },
    "團務完成": { bg: "#d5ecc1", text: "#4f8f63" }
  };

  const FAQ_COLORS = [
    { bg: "#f7e7d7", text: "#5b4634" },
    { bg: "#e3f0fb", text: "#345e7b" },
    { bg: "#e7f4ea", text: "#2f6b3d" },
    { bg: "#efe7fb", text: "#5a3a8b" },
    { bg: "#fde7e7", text: "#8b2f2f" }
  ];

  function showAuthOverlay() {
    const authScreen = document.getElementById("auth-screen");
    if (authScreen) {
      authScreen.style.setProperty("display", "flex", "important");
      authScreen.style.setProperty("z-index", "99999", "important");
    }
  }

  function hideAuthOverlay() {
    const authScreen = document.getElementById("auth-screen");
    if (authScreen) {
      authScreen.style.setProperty("display", "none", "important");
    }
  }

  // ================= 會員登入狀態管理（sessionStorage 暫存，不永久存取） =================
  let authMode = "login";
  let currentUser = JSON.parse(sessionStorage.getItem("cc_member_user") || "null");

  if (!currentUser || !currentUser.phone || !currentUser.password) {
    sessionStorage.removeItem("cc_member_user");
    currentUser = null;
    showAuthOverlay();
  }

  window.switchAuthMode = (mode) => {
    authMode = mode;
    const isReg = mode === "register";
    document.getElementById("tab-login").classList.toggle("active", !isReg);
    document.getElementById("tab-register").classList.toggle("active", isReg);
    document.getElementById("register-extra").style.display = isReg ? "block" : "none";
    document.getElementById("auth-name").required = isReg;
    document.getElementById("auth-email").required = isReg;
    document.getElementById("auth-submit-btn").textContent = isReg ? "完成註冊並登入" : "登入會員中心";
    document.getElementById("auth-msg").style.display = "none";
  };

  document.getElementById("auth-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById("auth-submit-btn");
    const msgBox = document.getElementById("auth-msg");
    const phone = document.getElementById("auth-phone").value.trim().replace(/[^\d]/g, "");
    const password = document.getElementById("auth-password").value.trim();
    const name = document.getElementById("auth-name").value.trim();
    const email = document.getElementById("auth-email").value.trim();

    if (!/^09\d{8}$/.test(phone)) {
      msgBox.textContent = "請輸入正確的 09 開頭 10 碼手機號碼！";
      msgBox.style.display = "block";
      return;
    }

    if (authMode === "register") {
      if (!name || !password || !phone || !email) {
        msgBox.textContent = "所有欄位皆為必填喔！請完整填寫。";
        msgBox.style.display = "block";
        return;
      }
      if (!/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(password)) {
        msgBox.textContent = "密碼需包含「英文字母＋數字」，且至少 6 個字元喔！";
        msgBox.style.display = "block";
        return;
      }
    }

    btn.disabled = true;
    btn.textContent = "驗證中...";
    msgBox.style.display = "none";

    try {
      const res = await fetch(GAS_URL, {
        method: "POST",
        body: JSON.stringify({ action: authMode, phone, password, name, email })
      });
      const json = await res.json();
      if (json.result === "success") {
        currentUser = {
          name: json.user.name,
          phone: json.user.phone,
          email: json.user.email || "",
          password
        };
        sessionStorage.setItem("cc_member_user", JSON.stringify(currentUser));
        sessionStorage.removeItem(`cc_dash_${currentUser.phone}`);
        enterMemberCenter();
      } else {
        msgBox.textContent = json.msg || "操作失敗，請重試";
        msgBox.style.display = "block";
      }
    } catch (err) {
      msgBox.textContent = "連線失敗，請稍後再試！";
      msgBox.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = authMode === "login" ? "登入會員中心" : "完成註冊並登入";
    }
  };

  function performLogout() {
    try {
      localStorage.removeItem("cc_member_user");
      sessionStorage.clear();
    } catch (e) {}
    currentUser = null;

    const sideNavEl = document.getElementById("side-nav");
    const menuToggleEl = document.getElementById("menu-toggle");
    const menuOverlayEl = document.getElementById("menu-overlay");
    if (sideNavEl) sideNavEl.classList.remove("open");
    if (menuToggleEl) menuToggleEl.classList.remove("open");
    if (menuOverlayEl) menuOverlayEl.classList.remove("show");

    const authFormEl = document.getElementById("auth-form");
    if (authFormEl) authFormEl.reset();
    if (typeof window.switchAuthMode === "function") {
      window.switchAuthMode("login");
    }

    const prepContainer = document.getElementById("preparing-list");
    const shipContainer = document.getElementById("shipped-list");
    if (prepContainer) prepContainer.innerHTML = "";
    if (shipContainer) shipContainer.innerHTML = "";

    showAuthOverlay();
  }

  window.logoutMember = performLogout;

  const logoutBtn = document.getElementById("logout-btn") || document.querySelector('button[onclick*="logoutMember"]');
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      performLogout();
    });
  }

  function enterMemberCenter() {
    hideAuthOverlay();
    document.getElementById("member-greeting").textContent = `嗨嗨！${currentUser.name} 💖`;
    document.getElementById("nav-user-badge").textContent = `👤 ${currentUser.name}（${currentUser.phone}）`;
    loadMemberDashboard(false);
  }

  window.switchOrderSubTab = (tab) => {
    document.getElementById("btn-sub-preparing").classList.toggle("active", tab === "preparing");
    document.getElementById("btn-sub-shipped").classList.toggle("active", tab === "shipped");
    document.getElementById("preparing-list").style.display = tab === "preparing" ? "block" : "none";
    document.getElementById("shipped-list").style.display = tab === "shipped" ? "block" : "none";
  };

  function renderDashboardData(data) {
    const prepContainer = document.getElementById("preparing-list");
    const shipContainer = document.getElementById("shipped-list");
    document.getElementById("count-preparing").textContent = data.preparing.length;
    document.getElementById("count-shipped").textContent = data.shipped.length;

    prepContainer.innerHTML = data.preparing.length
      ? data.preparing.map(r => renderOrderDetailCard(r, false)).join("")
      : '<div class="no-data" style="color:#777;">目前沒有準備中／尚未出貨的訂單喔 🧸</div>';

    shipContainer.innerHTML = data.shipped.length
      ? data.shipped.map(r => renderOrderDetailCard(r, true)).join("")
      : '<div class="no-data" style="color:#777;">尚無已出貨歷史紀錄</div>';
  }

  window.loadMemberDashboard = async (forceRefresh = true) => {
    if (!currentUser || !currentUser.phone || !currentUser.password) {
      performLogout();
      return;
    }
    const loading = document.getElementById("dashboard-loading");
    const prepContainer = document.getElementById("preparing-list");
    const cacheKey = `cc_dash_${currentUser.phone}`;
    const cachedRaw = sessionStorage.getItem(cacheKey);

    if (!forceRefresh && cachedRaw) {
      try {
        renderDashboardData(JSON.parse(cachedRaw));
      } catch (e) {}
    } else {
      loading.style.display = "block";
    }

    try {
      const res = await fetch(GAS_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "getDashboard",
          phone: currentUser.phone,
          password: currentUser.password
        })
      });
      const data = await res.json();
      loading.style.display = "none";

      if (data.result !== "success") {
        if (!cachedRaw) prepContainer.innerHTML = `<div class="no-data">${data.msg || "讀取失敗，請重新登入"}</div>`;
        return;
      }

      sessionStorage.setItem(cacheKey, JSON.stringify(data));
      renderDashboardData(data);
    } catch (e) {
      loading.style.display = "none";
      if (!cachedRaw) prepContainer.innerHTML = '<div class="no-data">讀取訂單失敗，請點擊重新整理再試一次。</div>';
    }
  };

  function renderOrderDetailCard(r, isShipped) {
    const headerStatusHtml = r.groupStatus
      ? renderChip(r.groupStatus, "margin:0; box-shadow:0 2px 6px rgba(0,0,0,0.12);")
      : `<span class="od-status-pill">${isShipped ? "✅CC出貨完畢" : "資料核對中"}</span>`;

    let chipsHtml = "";
    if (r.payMethod) chipsHtml += renderChip(r.payMethod);
    if (r.payStatus) chipsHtml += renderChip(r.payStatus);

    let rowsHtml = "";
    if (r.items && r.items.length > 0) {
      rowsHtml = r.items.map(it => {
        const qtyStr = (r.hideQty || it.hideQty) ? "" : ` <b>x${it.qty}</b>`;
        return `<div class="od-item-row">▪️ ${it.name}${qtyStr}</div>`;
      }).join("");
      if (r.sortPref) {
        rowsHtml += `<div class="od-card-badge">🎁 滿額卡/特典排序：${r.sortPref}</div>`;
      }
    } else {
      rowsHtml = `<div class="small" style="padding:4px 0;">（此筆無網站填單明細，請參考上方對帳與團務狀態）</div>`;
    }

    let amountFooterHtml = "";
    if (r.totalAmount || (r.unpaidAmt && r.unpaidAmt > 0)) {
      const formattedTotal = r.totalAmount
        ? (isNaN(Number(r.totalAmount)) ? r.totalAmount : `NT$ ${Number(r.totalAmount).toLocaleString("zh-TW")}`)
        : "";
      amountFooterHtml = `
        <div class="od-total-footer">
          ${formattedTotal ? `<div class="od-total-main">訂單總金額：<span>${formattedTotal}</span></div>` : ""}
          ${(r.unpaidAmt && r.unpaidAmt > 0) ? `<div class="od-total-unpaid">⚠️ 尚有未付／二補金額：NT$ ${Number(r.unpaidAmt).toLocaleString("zh-TW")}</div>` : ""}
        </div>
      `;
    }

    const itemsBoxHtml = `<div class="od-items-box">${rowsHtml}${amountFooterHtml}</div>`;

    const noteHtml = (r.note && r.note.trim() !== "" && r.note.trim() !== "-")
      ? `<div class="od-note-box">📝 備註：${r.note.replace(/\n/g, "<br>")}</div>`
      : "";

    const myshipBtn = (!isShipped && r.canMyshipOrder && MYSHIP_URL && !MYSHIP_URL.includes("請貼上"))
      ? `<a href="${MYSHIP_URL}" target="_blank" class="button" style="display:block; text-align:center; text-decoration:none; background:#D1606A; margin-top:12px;">🛒 前往賣貨便賣場</a>`
      : "";

    return `
      <div class="order-detail-card">
        <div class="od-header ${isShipped ? "shipped" : ""}">
          <span>🛍️ ${r.groupName}</span>
          ${headerStatusHtml}
        </div>
        <div class="od-body">
          ${chipsHtml ? `<div class="od-chips-row">${chipsHtml}</div>` : ""}
          ${itemsBoxHtml}
          ${noteHtml}
          ${myshipBtn}
        </div>
      </div>
    `;
  }

  // ================= 原本官網通用函式（完整保留） =================
  function findVal(row, options, fallbackIdx) {
    const keys = Object.keys(row);
    for (let opt of options) {
      const match = keys.find(k => k.trim().toLowerCase() === opt.toLowerCase());
      if (match && row[match] !== undefined && row[match] !== null) return String(row[match]).trim();
    }
    return row[`col_${fallbackIdx}`] !== undefined && row[`col_${fallbackIdx}`] !== null ? String(row[`col_${fallbackIdx}`]).trim() : "";
  }

  async function fetchSheet(sheetName) {
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?sheet=${encodeURIComponent(sheetName)}&tqx=out:json`;
    try {
      const res = await fetch(url);
      const text = await res.text();
      const jsonStr = text.substring(text.indexOf("{"), text.lastIndexOf("}") + 1);
      const json = JSON.parse(jsonStr);
      const cols = json.table.cols.map((c, i) => (c && c.label && c.label.trim()) ? c.label.trim() : `col_${i}`);
      return json.table.rows.map(r => {
        const obj = {};
        if (!r.c) return obj;
        r.c.forEach((cell, i) => {
          const key = cols[i];
          if (!cell) obj[key] = "";
          else {
            let val = (cell.v !== undefined && cell.v !== null) ? cell.v : (cell.f !== undefined && cell.f !== null ? cell.f : "");
            obj[key] = String(val).trim();
          }
        });
        return obj;
      });
    } catch (e) { return []; }
  }

  const menuToggle = document.getElementById("menu-toggle");
  const sideNav = document.getElementById("side-nav");
  const menuOverlay = document.getElementById("menu-overlay");
  function toggleMenu() {
    menuToggle.classList.toggle("open");
    sideNav.classList.toggle("open");
    menuOverlay.classList.toggle("show");
  }
  menuToggle.onclick = toggleMenu;
  menuOverlay.onclick = toggleMenu;

  function renderChip(text, extraStyle = "") {
    const t = String(text || ""); if (!t.trim()) return "";
    const norm = t.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, "").toLowerCase();
    let color = null;
    for (const [k, v] of Object.entries(CHIP_COLOR_MAP)) {
      if (k.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, "").toLowerCase() === norm) { color = v; break; }
    }
    return color
      ? `<span class="chip" style="background:${color.bg}; color:${color.text}; ${extraStyle}">${t}</span>`
      : `<span class="chip" style="${extraStyle}">${t}</span>`;
  }

  let summaryLoaded = false;
  async function loadSummary() {
    const container = document.getElementById("summary-list");
    container.innerHTML = '<div class="small">讀取中…</div>';
    const data = await fetchSheet(SUMMARY_SHEET);
    if (!data.length) { container.innerHTML = '<div class="no-data">目前無資料</div>'; return; }
    const grouped = {};
    data.forEach(row => {
      const item = findVal(row, ["ITEM"], 0);
      const status = findVal(row, ["Activity type"], 1);
      if (!item || !status || status === "全數出貨完畢" || item === "ITEM") return;
      if (!grouped[status]) grouped[status] = [];
      grouped[status].push({ item, note: findVal(row, ["Notes"], 2), url: findVal(row, ["表單網址"], 3) });
    });
    container.innerHTML = "";
    Object.keys(grouped).forEach(status => {
      const card = document.createElement("div"); card.className = "card";
      let html = `<div class="status">${status}</div>`;
      grouped[status].forEach((e, i) => {
        html += `${i > 0 ? '<hr class="sub-sep">' : ''}<p><span class="label">名稱 ： </span>${e.item}</p>`;
        if (e.note) html += `<p><span class="label">備註 ： </span>${e.note.replace(/\n/g, "<br>")}</p>`;
        if (e.url) html += `<p><a class="summary-link" href="${e.url}" target="_blank">👉 查看表單網址</a></p>`;
      });
      card.innerHTML = html; container.appendChild(card);
    });
    summaryLoaded = true;
  }

  let faqLoaded = false;
  async function loadFAQ() {
    const container = document.getElementById("faq-list");
    container.innerHTML = "讀取中...";
    const data = await fetchSheet(FAQ_SHEET);
    const grouped = {};
    const order = [];
    data.forEach(r => {
      const cat = findVal(r, ["分類"], 0) || "常見問題";
      const q = findVal(r, ["問題"], 1);
      const a = findVal(r, ["答案"], 2);
      if (!q || cat === "分類") return;
      if (!grouped[cat]) { grouped[cat] = []; order.push(cat); }
      grouped[cat].push({ q, a });
    });
    container.innerHTML = "";
    order.forEach((cat, index) => {
      const color = FAQ_COLORS[index % FAQ_COLORS.length];
      let html = `<div class="faq-category-card"><div class="faq-category-header" style="background:${color.bg}; color:${color.text};">${cat}</div>`;
      grouped[cat].forEach(item => {
        html += `<details class="faq-item"><summary><span>${item.q}</span> <span class="faq-arrow">▸</span></summary><div class="faq-answer">${item.a.replace(/\n/g, "<br>")}</div></details>`;
      });
      container.innerHTML += html + `</div>`;
    });
    faqLoaded = true;
  }

  let channelLoaded = false;
  async function loadChannelStatus() {
    const container = document.getElementById("channel-list");
    container.innerHTML = '<div class="small">讀取中…</div>';
    const data = await fetchSheet(CHANNEL_SHEET);
    if (!data.length || data.length < 2) { container.innerHTML = "無資料"; return; }

    const headers = Object.keys(data[0] || {});
    const channelKey = headers[0];
    const versionKeys = headers.slice(1);
    const versionRow = data[0];
    const rows = data.slice(1).filter(r => String(r[channelKey] || "").trim());
    const activeVersions = versionKeys.filter(vKey => rows.some(r => String(r[vKey] || "").trim()));

    function getChannelChipCls(text) {
      const t = String(text || "");
      if (t.includes("有特典")) return "chip-green";
      if (t.includes("無特典")) return "chip-red";
      if (t.includes("品切")) return "chip-purple";
      if (t.includes("斷貨")) return "chip-gray";
      return "chip-blue";
    }

    let html = `<div class="table-wrapper"><table class="order-table channel-table"><thead><tr><th>通路</th>${activeVersions.map(vKey => `<th>${String(versionRow[vKey] || "").trim()}</th>`).join("")}</tr></thead><tbody>`;
    rows.forEach(r => {
      html += `<tr><td><span class="label">${String(r[channelKey] || "").trim()}</span></td>`;
      activeVersions.forEach(vKey => {
        const val = String(r[vKey] || "").trim();
        html += `<td>${val ? `<span class="chip ${getChannelChipCls(val)}">${val}</span>` : ""}</td>`;
      });
      html += `</tr>`;
    });
    container.innerHTML = html + "</tbody></table></div>";
    channelLoaded = true;
  }

  let orderProducts = [];
  let cart = [];
  let campaignGroups = {};

  async function initOrderPage() {
    if (orderProducts.length) return;
    orderProducts = await fetchSheet(ORDER_ITEMS_SHEET);
    const campaigns = [...new Set(orderProducts.map(p => findVal(p, ["團務名稱"], 0)))].filter(v => v && v !== "團務名稱");
    const select = document.getElementById("campaign-select");
    select.innerHTML = '<option value="">-- 請選擇團務 --</option>';
    campaigns.forEach(c => { select.innerHTML += `<option value="${c}">${c}</option>`; });
    select.onchange = (e) => renderOrderProducts(e.target.value);
  }

  function renderOrderProducts(camp) {
    const container = document.getElementById("order-product-list");
    if (!camp) { container.style.display = "none"; return; }
    container.style.display = "grid"; container.innerHTML = "";

    campaignGroups = {};
    orderProducts.filter(p => findVal(p, ["團務名稱"], 0) === camp).forEach(p => {
      const cat = findVal(p, ["分類"], 1);
      const variant = findVal(p, ["款式"], 2);
      const price = findVal(p, ["單價"], 3);
      const img = findVal(p, ["照片網址"], 4);

      if (!campaignGroups[cat]) {
        campaignGroups[cat] = { camp: camp, name: cat, price: price, img: img, variants: [] };
      }
      campaignGroups[cat].variants.push({ name: variant, price: price });
    });

    Object.keys(campaignGroups).forEach(cat => {
      const d = campaignGroups[cat];
      const card = document.createElement("div");
      card.className = "product-card";
      card.onclick = () => openProductModal(cat);
      card.innerHTML = `<img src="${d.img || ''}" loading="lazy"><div class="p-category">${cat}</div><div class="p-price">$${d.price}</div><div class="small" style="color:#76a5c2; margin-top:5px;">點擊選款式</div>`;
      container.appendChild(card);
    });
  }

  window.openProductModal = (catName) => {
    const d = campaignGroups[catName];
    const snapshot = JSON.parse(JSON.stringify(d));
    document.getElementById("detail-img-container").innerHTML = `<img src="${snapshot.img || ''}" style="width:100%; border-radius:15px;">`;
    document.getElementById("detail-title").textContent = snapshot.name;
    const defaultPrice = snapshot.variants[0] ? snapshot.variants[0].price : snapshot.price;
    document.getElementById("detail-price").textContent = `$${defaultPrice}`;
    document.getElementById("detail-qty").value = 1;

    const sel = document.getElementById("detail-variant-select");
    sel.innerHTML = snapshot.variants.map((v, idx) => `<option value="${idx}">${v.name}</option>`).join("");
    sel.onchange = () => {
      document.getElementById("detail-price").textContent = `$${snapshot.variants[sel.value].price}`;
    };

    document.getElementById("add-to-cart-btn").onclick = () => {
      const variantObj = snapshot.variants[sel.value];
      const qty = parseInt(document.getElementById("detail-qty").value);
      const existing = cart.find(i => i.camp === snapshot.camp && i.cat === snapshot.name && i.variant === variantObj.name);
      if (existing) existing.qty += qty;
      else cart.push({ camp: snapshot.camp, cat: snapshot.name, variant: variantObj.name, price: variantObj.price, qty });
      updateCartUI(); closeProductModal();
    };
    document.getElementById("product-detail-modal").style.display = "block";
  };

  window.closeProductModal = () => { document.getElementById("product-detail-modal").style.display = "none"; };
  window.changeDetailQty = (v) => { let i = document.getElementById("detail-qty"); i.value = Math.max(1, parseInt(i.value) + v); };

  function updateCartUI() {
    document.getElementById("cart-count").textContent = cart.reduce((acc, i) => acc + i.qty, 0);
    let total = 0;
    document.getElementById("cart-items-container").innerHTML = cart.map((item, idx) => {
      const sub = Number(item.price) * item.qty; total += sub;
      return `<div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; margin-bottom:10px;">
        <div><span style="background:#e3f0fb; color:#345e7b; padding:2px 6px; border-radius:4px; font-size:11px; font-weight:bold; margin-right:4px;">${item.camp}</span><br><b>${item.cat}</b><br><span class="small">${item.variant} x ${item.qty}</span></div>
        <div style="font-weight:700;">$${sub} <span onclick="removeFromCart(${idx})" style="color:red; cursor:pointer; margin-left:10px;">✕</span></div>
      </div>`;
    }).join("");
    document.getElementById("cart-total-amount").textContent = total;
  }
  window.removeFromCart = (idx) => { cart.splice(idx, 1); updateCartUI(); };
  window.toggleCartModal = () => {
    const m = document.getElementById("cart-modal");
    const willOpen = m.style.display !== "block";
    m.style.display = willOpen ? "block" : "none";
    if (willOpen && currentUser) {
      document.getElementById("checkout-member-badge").textContent = `👤 訂購會員：${currentUser.name}（${currentUser.phone}）`;
    }
  };

  document.getElementById("order-submit-form").onsubmit = async function(e) {
    e.preventDefault();
    if (!cart.length) return alert("購物車是空的唷！");
    if (!currentUser) return alert("請先登入會員帳號！");

    const checkLine = confirm("⚠️ 【重要提醒】\n\n請問您是否已到官方LINE「綁定手機號碼」？\n\n✅ 已綁定：請點選「確定」送出訂單\n❌ 未綁定：請點選「取消」並先前往綁定");
    if (!checkLine) return;

    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "處理中...";

    const orderData = {
      campaign: "MULTIPLE_CAMPAIGNS",
      name: currentUser.name,
      lineName: document.getElementById("form-order-line").value.trim(),
      phone: currentUser.phone,
      email: currentUser.email || "",
      sortPreference: document.getElementById("form-order-sort").value.trim() || "無",
      total: document.getElementById("cart-total-amount").textContent,
      cartArray: cart
    };

    try {
      await fetch(GAS_URL, { method: "POST", body: JSON.stringify(orderData) });
      alert("訂單已成功送出！🧸\n資料已同步至後台，請前往 LINE 收取自動發送的資訊。");
      cart = [];
      updateCartUI();
      toggleCartModal();
      this.reset();
      loadMemberDashboard(true);
    } catch (error) {
      alert("送出失敗，請檢查網路或部署權限設定！");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "確認下單";
    }
  };

  function switchPage(id) {
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.page === id));
    if (id === "summary-page" && !summaryLoaded) loadSummary();
    if (id === "faq-page" && !faqLoaded) loadFAQ();
    if (id === "order-page") initOrderPage();
    if (id === "channel-page" && !channelLoaded) loadChannelStatus();
    if (sideNav.classList.contains("open")) toggleMenu();
  }
  document.querySelectorAll(".tab-btn").forEach(b => b.onclick = () => switchPage(b.dataset.page));

  async function initChannelTabVisibility() {
    try {
      const data = await fetchSheet(CHANNEL_SHEET);
      if (data.length > 1) document.getElementById("channel-tab").style.display = "";
    } catch (e) { }
  }
  initChannelTabVisibility();

  if (currentUser && currentUser.phone && currentUser.password) {
    enterMemberCenter();
  } else {
    showAuthOverlay();
  }
});
