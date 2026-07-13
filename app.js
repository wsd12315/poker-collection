(function () {
  "use strict";

  const suits = [
    { id: "spades", name: "黑桃", symbol: "♠", color: "black", order: 0 },
    { id: "hearts", name: "红桃", symbol: "♥", color: "red", order: 1 },
    { id: "clubs", name: "梅花", symbol: "♣", color: "black", order: 2 },
    { id: "diamonds", name: "方块", symbol: "♦", color: "red", order: 3 }
  ];
  const ranks = [
    { id: "A", label: "A", name: "A", order: 1 },
    { id: "2", label: "2", name: "2", order: 2 },
    { id: "3", label: "3", name: "3", order: 3 },
    { id: "4", label: "4", name: "4", order: 4 },
    { id: "5", label: "5", name: "5", order: 5 },
    { id: "6", label: "6", name: "6", order: 6 },
    { id: "7", label: "7", name: "7", order: 7 },
    { id: "8", label: "8", name: "8", order: 8 },
    { id: "9", label: "9", name: "9", order: 9 },
    { id: "10", label: "10", name: "10", order: 10 },
    { id: "J", label: "J", name: "J", order: 11 },
    { id: "Q", label: "Q", name: "Q", order: 12 },
    { id: "K", label: "K", name: "K", order: 13 }
  ];

  const cards = suits.flatMap((suit) => ranks.map((rank) => ({
    id: `${suit.id}-${rank.id}`,
    suit: suit.id,
    suitName: suit.name,
    suitSymbol: suit.symbol,
    suitOrder: suit.order,
    rank: rank.id,
    rankLabel: rank.label,
    rankOrder: rank.order,
    color: suit.color,
    name: `${suit.name}${rank.name}`,
    joker: false
  }))).concat([
    { id: "joker-small", suit: "joker", suitName: "小王", suitSymbol: "★", suitOrder: 4, rank: "SJ", rankLabel: "小王", rankOrder: 14, color: "black", name: "小王", joker: true },
    { id: "joker-big", suit: "joker", suitName: "大王", suitSymbol: "★", suitOrder: 4, rank: "BJ", rankLabel: "大王", rankOrder: 15, color: "red", name: "大王", joker: true }
  ]);

  const storageKey = "poker-collection-v1";
  const state = {
    owned: loadOwned(),
    filter: "all",
    sort: "suit",
    ascending: true
  };
  const el = {
    grid: document.getElementById("cardGrid"),
    empty: document.getElementById("emptyState"),
    title: document.getElementById("collectionTitle"),
    visible: document.getElementById("visibleCount"),
    owned: document.getElementById("ownedCount"),
    missing: document.getElementById("missingCount"),
    percent: document.getElementById("percentCount"),
    summary: document.getElementById("summaryText"),
    progress: document.getElementById("progressBar"),
    ownedTab: document.getElementById("ownedTabCount"),
    missingTab: document.getElementById("missingTabCount"),
    menu: document.getElementById("moreMenu"),
    more: document.getElementById("moreButton"),
    toast: document.getElementById("toast"),
    importInput: document.getElementById("importInput"),
    dialog: document.getElementById("confirmDialog")
  };
  let toastTimer;

  function loadOwned() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(saved) ? saved.filter((id) => cards.some((card) => card.id === id)) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveOwned() {
    localStorage.setItem(storageKey, JSON.stringify([...state.owned]));
  }

  function getVisibleCards() {
    const filtered = cards.filter((card) => {
      if (state.filter === "owned") return state.owned.has(card.id);
      if (state.filter === "missing") return !state.owned.has(card.id);
      return true;
    });
    return filtered.sort((a, b) => {
      let result = 0;
      if (state.sort === "suit") result = a.suitOrder - b.suitOrder || a.rankOrder - b.rankOrder;
      if (state.sort === "rank") result = a.rankOrder - b.rankOrder || a.suitOrder - b.suitOrder;
      if (state.sort === "status") result = Number(state.owned.has(b.id)) - Number(state.owned.has(a.id)) || a.suitOrder - b.suitOrder || a.rankOrder - b.rankOrder;
      return state.ascending ? result : -result;
    });
  }

  function cardMarkup(card) {
    if (card.joker) {
      return `<span class="joker-mark"><span class="joker-star">${card.suitSymbol}</span><span class="joker-name">${card.rankLabel}</span></span><span class="status-mark">✓</span>`;
    }
    return `<span class="corner"><span class="rank">${card.rankLabel}</span><span class="corner-suit">${card.suitSymbol}</span></span><span class="center-suit">${card.suitSymbol}</span><span class="corner bottom"><span class="rank">${card.rankLabel}</span><span class="corner-suit">${card.suitSymbol}</span></span><span class="status-mark">✓</span>`;
  }

  function render() {
    const visibleCards = getVisibleCards();
    el.grid.replaceChildren(...visibleCards.map((card) => {
      const button = document.createElement("button");
      const owned = state.owned.has(card.id);
      button.type = "button";
      button.className = `playing-card ${card.color === "red" ? "red" : ""} ${owned ? "owned" : ""}`;
      button.dataset.id = card.id;
      button.setAttribute("aria-label", `${card.name}，${owned ? "已有" : "缺少"}`);
      button.setAttribute("aria-pressed", String(owned));
      button.innerHTML = cardMarkup(card);
      return button;
    }));

    const ownedCount = state.owned.size;
    const missingCount = cards.length - ownedCount;
    const percent = Math.round(ownedCount / cards.length * 100);
    el.owned.textContent = ownedCount;
    el.missing.textContent = missingCount;
    el.percent.textContent = `${percent}%`;
    el.summary.textContent = `已收集 ${ownedCount} / ${cards.length} 张`;
    el.progress.style.width = `${percent}%`;
    el.ownedTab.textContent = ownedCount;
    el.missingTab.textContent = missingCount;
    el.visible.textContent = `${visibleCards.length} 张`;
    el.title.textContent = state.filter === "owned" ? "已有的牌" : state.filter === "missing" ? "缺少的牌" : "全部牌";
    el.empty.hidden = visibleCards.length !== 0;
    el.grid.hidden = visibleCards.length === 0;
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    el.toast.textContent = message;
    el.toast.classList.add("show");
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 1800);
  }

  el.grid.addEventListener("click", (event) => {
    const button = event.target.closest(".playing-card");
    if (!button) return;
    const id = button.dataset.id;
    if (state.owned.has(id)) state.owned.delete(id); else state.owned.add(id);
    saveOwned();
    render();
  });

  document.getElementById("filterTabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    render();
  });

  document.getElementById("sortControl").addEventListener("click", (event) => {
    const button = event.target.closest("[data-sort]");
    if (!button) return;
    state.sort = button.dataset.sort;
    document.querySelectorAll("[data-sort]").forEach((item) => item.classList.toggle("active", item === button));
    render();
  });

  document.getElementById("sortDirection").addEventListener("click", () => {
    state.ascending = !state.ascending;
    document.getElementById("sortDirection").style.transform = state.ascending ? "none" : "rotate(180deg)";
    render();
    showToast(state.ascending ? "正序排列" : "倒序排列");
  });

  el.more.addEventListener("click", (event) => {
    event.stopPropagation();
    el.menu.hidden = !el.menu.hidden;
  });
  el.menu.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", () => { el.menu.hidden = true; });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") el.menu.hidden = true; });

  document.getElementById("exportButton").addEventListener("click", () => {
    const payload = { app: "扑克收集册", version: 1, exportedAt: new Date().toISOString(), owned: [...state.owned] };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `扑克收集记录-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    el.menu.hidden = true;
    showToast("记录已导出");
  });

  document.getElementById("importButton").addEventListener("click", () => {
    el.importInput.click();
    el.menu.hidden = true;
  });

  el.importInput.addEventListener("change", async () => {
    const file = el.importInput.files[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (!payload || !Array.isArray(payload.owned)) throw new Error("invalid");
      const validIds = new Set(cards.map((card) => card.id));
      state.owned = new Set(payload.owned.filter((id) => validIds.has(id)));
      saveOwned();
      render();
      showToast(`已导入 ${state.owned.size} 张牌`);
    } catch (_) {
      showToast("文件格式不正确");
    } finally {
      el.importInput.value = "";
    }
  });

  document.getElementById("resetButton").addEventListener("click", () => {
    el.menu.hidden = true;
    if (typeof el.dialog.showModal === "function") el.dialog.showModal();
    else if (window.confirm("清空所有记录？")) resetCollection();
  });

  el.dialog.addEventListener("close", () => {
    if (el.dialog.returnValue === "confirm") resetCollection();
  });

  function resetCollection() {
    state.owned.clear();
    saveOwned();
    render();
    showToast("记录已清空");
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  render();
}());
