"use strict";

/* =========================================
   SUPABASE BAĞLANTISI
========================================= */

const SUPABASE_URL = "https://mghcpqjzqbqulhramagj.supabase.co";
const SUPABASE_KEY = "sb_publishable_7mwv1NmSrp0Fzd8Trj5k2A_8kGuj1bV";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const PHOTO_BUCKET = "couple-memories";

/* =========================================
   HTML ELEMANLARI
========================================= */

const scene = document.getElementById("scene");
const pull = document.getElementById("pull");
const pullHint = document.getElementById("pullHint");
const openingLamp = document.getElementById("openingLamp");
const romanticMessage = document.getElementById("romanticMessage");
const openingPhotoOptions = document.getElementById("openingPhotoOptions");

const login = document.getElementById("login");
const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const forgotPassword = document.getElementById("forgotPassword");
const authMessage = document.getElementById("authMessage");

const resetSection = document.getElementById("resetSection");
const resetForm = document.getElementById("resetForm");

const dashboard = document.getElementById("dashboard");
const logoutButton = document.getElementById("logout");
const accountSettingsForm = document.getElementById("accountSettingsForm");
const settingsUsernameInput = document.getElementById("settingsUsername");
const settingsPasswordInput = document.getElementById("settingsPassword");
const settingsPasswordConfirmInput = document.getElementById("settingsPasswordConfirm");
const accountSettingsMessage = document.getElementById("accountSettingsMessage");

const userName = document.getElementById("userName");
const coupleNames = document.getElementById("coupleNames");
const partnerStatus = document.getElementById("partnerStatus");

const lettersList = document.getElementById("lettersList");
const memoriesList = document.getElementById("memoriesList");
const photosList = document.getElementById("photosList");
const videosList = document.getElementById("videosList");
const musicList = document.getElementById("musicList");
const backgroundMusicSelect = document.getElementById("backgroundMusicSelect");
const backgroundMusicStatus = document.getElementById("backgroundMusicStatus");
const backgroundMusicPlayer = document.getElementById("backgroundMusicPlayer");
const notificationsList = document.getElementById("notificationsList");
const notificationBadge = document.getElementById("notificationBadge");
const favoritesList = document.getElementById("favoritesList");
const specialDaysList = document.getElementById("specialDaysList");
const globalSearch = document.getElementById("globalSearch");
const typeFilter = document.getElementById("typeFilter");
const dateFilter = document.getElementById("dateFilter");

const letterForm = document.getElementById("letterForm");
const memoryForm = document.getElementById("memoryForm");
const photoForm = document.getElementById("photoForm");
const albumForm = document.getElementById("albumForm");
const musicForm = document.getElementById("musicForm");
const specialDayForm = document.getElementById("specialDayForm");

const toast = document.getElementById("toast");

/* Tek dünya: romantik gül bahçesi */
const worldThemes = { rose: true };
function applyWorldTheme() {
  document.documentElement.dataset.theme = "rose";
  try { localStorage.setItem("little-world-theme", "rose"); } catch {}
  document.getElementById("worldThemeSelect")?.closest(".theme-picker-wrap")?.remove();
}
function installWorldThemePicker() {
  const right = document.querySelector(".topbar-right");
  if (!right) return;
  document.getElementById("worldThemeSelect")?.closest(".theme-picker-wrap")?.remove();
  applyWorldTheme("rose");
  installDashboardLandscapePicker();
}
function applyDashboardLandscape(index, remember = true) {
  const photo = openingLandscapes[Number(index)];
  if (!photo) return;
  const wallpaper = `url("${photo.url}")`;
  document.documentElement.style.setProperty("--dashboard-wallpaper", wallpaper);
  dashboard.classList.toggle("aurora-active", Boolean(photo.aurora));
  dashboard.style.setProperty("--dashboard-wallpaper", wallpaper);
  const picker = document.getElementById("dashboardLandscapeSelect");
  if (picker) picker.value = String(index);
  if (remember) { try { localStorage.setItem("dashboard-landscape-index", String(index)); } catch {} }
}
function installDashboardLandscapePicker() {
  const right = document.querySelector(".topbar-right");
  if (!right || document.getElementById("dashboardLandscapeSelect")) return;
  const wrapper = document.createElement("label");
  wrapper.className = "theme-picker-wrap landscape-picker-wrap";
  wrapper.innerHTML = '<span>Manzara</span><select id="dashboardLandscapeSelect" aria-label="Ana sayfa arka planını seç"></select>';
  const select = wrapper.querySelector("select");
  select.innerHTML = openingLandscapes.map((photo, index) => `<option value="${index}">${photo.name}</option>`).join("");
  select.addEventListener("change", event => applyDashboardLandscape(event.target.value));
  right.insertBefore(wrapper, right.firstChild);
  let saved = 0;
  try { saved = Number(localStorage.getItem("dashboard-landscape-index") ?? 0); } catch {}
  applyDashboardLandscape(Number.isInteger(saved) && saved >= 0 && saved < openingLandscapes.length ? saved : 0, false);
}

/* =========================================
   UYGULAMA DURUMU
========================================= */

let currentUser = null;
let currentProfile = null;
let lampIsOn = false;
let messageIndex = 0;
let messageTimer = null;
let messageChangeTimer = null;
let toastTimer = null;
let partnerProfile = null;
let backgroundMusicChannel = null;
let availableMusicRows = [];
let specialDayReminderFunctionAvailable = false;
let favoriteRows = [];
let photoAlbums = [];
let activeAlbumId = "__loose";
let readLetterIds = new Set();
let renderedMedia = [];
const favoriteCatalog = new Map();

/* =========================================
   YARDIMCI FONKSİYONLAR
========================================= */


function installCommentWidgets(root = document) {
  root.querySelectorAll("article.content-item").forEach(card => {
    if (card.classList.contains("future-capsule") || card.querySelector(".letter-locked-label")) return;
    let widget = card.querySelector(".comment-widget");
    if (!widget) {
      let type = card.dataset.commentType || "";
      let id = card.dataset.commentId || "";
      if (!type && card.id) {
        const parts = card.id.split("-");
        const prefix = parts[0] === "item" ? parts[1] : parts[0];
        id = parts[0] === "item" ? parts.slice(2).join("-") : parts.slice(1).join("-");
        type = ({ letter: "letters", memory: "memories", photo: "photos", media: "couple_media", music: "music" })[prefix] || "";
      }
      if (!type || !id || id === "undefined") return;
      widget = document.createElement("section");
      widget.className = "comment-widget";
      widget.dataset.commentType = type;
      widget.dataset.commentId = id;
      widget.innerHTML = '<div class="comment-panel"><div class="comment-panel-heading"><strong>♡ Yorumlar</strong></div><div class="comment-list"><p class="comment-loading">Yorumlar yükleniyor...</p></div><form class="comment-form"><input type="hidden" name="parent_id" value=""><label class="sr-only">Yorum yaz</label><textarea name="body" maxlength="2000" rows="2" required placeholder="Bu fotoğrafa bir not bırak..."></textarea><button type="submit">Gönder ♡</button></form></div>';
      card.append(widget);
    }
    // Eski açılır yorum penceresini her yüklemede kalıcı, kart içi görünüme dönüştür.
    widget.querySelectorAll(".comment-toggle,.comment-close").forEach(el => el.remove());
    const panel = widget.querySelector(".comment-panel");
    if (panel) {
      panel.hidden = false;
      panel.removeAttribute("hidden");
      panel.style.cssText = "position:static!important;inset:auto!important;display:flex!important;transform:none!important;width:100%!important;max-width:none!important;max-height:none!important;overflow:visible!important;margin:0!important;box-shadow:none!important;animation:none!important;";
    }
    if (!widget.dataset.commentsLoaded) fetchCommentThread(widget);
  });
}

async function fetchCommentThread(widget) {
  const list = widget.querySelector(".comment-list");
  const { data, error } = await supabaseClient.from("content_comments")
    .select("id,target_type,target_id,parent_id,body,created_by,created_at")
    .eq("target_type", widget.dataset.commentType).eq("target_id", widget.dataset.commentId)
    .order("created_at", { ascending: true });
  if (error) {
    list.innerHTML = '<p class="comment-error">Yorumlar yüklenemedi.</p>';
    return;
  }
  const rows = data || [];
  widget.dataset.commentsLoaded = "true";
  const toggle = widget.querySelector(".comment-toggle");
  if (toggle) toggle.innerHTML = '♡ Yorumlar <span>· ' + rows.length + '</span>';
  const roots = rows.filter(row => !row.parent_id);
  list.innerHTML = roots.length ? roots.map(row => {
    const replies = rows.filter(reply => reply.parent_id === row.id);
    return '<article class="comment-entry"><div><strong>' + escapeHtml(getCreatorName(row.created_by)) + '</strong><time>' + escapeHtml(formatDate(row.created_at)) + '</time></div><p>' + escapeHtml(row.body) + '</p><button type="button" class="comment-reply-button" data-reply-comment="' + escapeHtml(row.id) + '">Yanıtla</button>' +
      replies.map(reply => '<article class="comment-entry comment-reply"><div><strong>' + escapeHtml(getCreatorName(reply.created_by)) + '</strong><time>' + escapeHtml(formatDate(reply.created_at)) + '</time></div><p>' + escapeHtml(reply.body) + '</p></article>').join("") + '</article>';
  }).join("") : '<p class="comment-empty">İlk notu sen bırak. ♡</p>';
}

document.addEventListener("click", async event => {
  const toggle = event.target.closest(".comment-toggle");
  const closeComments = event.target.closest(".comment-close");
  if (closeComments) {
    const widget = closeComments.closest(".comment-widget");
    const panel = widget.querySelector(".comment-panel");
    panel.hidden = true; widget.closest(".content-item")?.classList.remove("comments-open");
  }
  if (toggle) {
    const widget = toggle.closest(".comment-widget");
    const panel = widget.querySelector(".comment-panel");
    const open = panel.hidden;
    document.querySelectorAll(".comment-panel:not([hidden])").forEach(other => { other.hidden = true; other.closest(".comment-widget")?.closest(".content-item")?.classList.remove("comments-open"); });
    document.querySelectorAll(".comment-toggle[aria-expanded=true]").forEach(button => button.setAttribute("aria-expanded", "false"));
    panel.hidden = !open; widget.closest(".content-item")?.classList.toggle("comments-open", open); toggle.setAttribute("aria-expanded", String(open));
    if (open) await fetchCommentThread(widget);
  }
  const reply = event.target.closest("[data-reply-comment]");
  if (reply) {
    const form = reply.closest(".comment-widget").querySelector(".comment-form");
    form.elements.parent_id.value = reply.dataset.replyComment;
    form.elements.body.placeholder = "Yanıtını yaz...";
    form.elements.body.focus();
  }
});

document.addEventListener("submit", async event => {
  const form = event.target.closest(".comment-form");
  if (!form) return;
  event.preventDefault();
  if (!currentUser) return;
  const widget = form.closest(".comment-widget");
  const body = form.elements.body.value.trim();
  if (!body) return;
  const button = form.querySelector('button[type="submit"]') || form.querySelector("button");
  button.disabled = true;
  const { error } = await supabaseClient.from("content_comments").insert({
    target_type: widget.dataset.commentType, target_id: widget.dataset.commentId,
    parent_id: form.elements.parent_id.value || null, body,
    created_by: currentUser.id, partner_id: currentProfile?.partner_id || null
  });
  button.disabled = false;
  if (error) { showToast("Yorum kaydedilemedi: " + getErrorMessage(error)); return; }
  const notificationType = ({ letters: "letter", memories: "memory", photos: "photo", couple_media: "media", music: "music" })[widget.dataset.commentType];
  if (currentProfile?.partner_id && notificationType) {
    const { error: notificationError } = await supabaseClient.from("notifications").insert({ recipient_id: currentProfile.partner_id, actor_id: currentUser.id, item_type: notificationType, item_id: widget.dataset.commentId, title: "Yeni bir yorum", message: body, is_read: false });
    if (notificationError) console.info("Yorum bildirimi kaydedilemedi:", notificationError.message);
  }
  form.reset(); form.elements.body.placeholder = "Bu içeriğe bir not bırak...";
  await fetchCommentThread(widget);
  showToast("Notun anının yanına bırakıldı. ♡");
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function isFutureDelivery(value) {
  if (!value) return false;
  const date = String(value).slice(0, 10);
  return date > getLocalDate();
}

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();

  return new Date(now.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function setFormMessage(id, message) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = message;
  }
}

function getErrorMessage(error) {
  return error?.message || "Bilinmeyen bir hata oluştu.";
}

function getCreatorName(id) {
  if (id === currentUser?.id) return currentProfile?.display_name || currentProfile?.username || "Sen";
  if (id === partnerProfile?.id) return partnerProfile.display_name || partnerProfile.username || "Partnerin";
  return "Birlikte";
}

function itemDomId(type, id) {
  return `item-${type}-${id}`;
}

function favoriteButton(type, id) {
  const isFavorite = favoriteRows.some(row => row.item_type === type && row.item_id === id);
  return `<button type="button" class="favorite-toggle" data-favorite-type="${escapeHtml(type)}" data-favorite-id="${escapeHtml(id)}" aria-pressed="${isFavorite}" aria-label="${isFavorite ? "Favorilerden çıkar" : "Favorilere ekle"}">${isFavorite ? "♥" : "♡"}</button>`;
}

function rememberFavoriteItem(type, item) {
  const id = item.id;
  favoriteCatalog.set(`${type}:${id}`, {
    type,
    id,
    title: item.title || item.caption || "Küçük dünyamızdan bir parça",
    summary: item.description || item.caption || item.artist || ""
  });
}

function bindFavoriteButtons(container) {
  container.querySelectorAll("[data-favorite-type]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!currentUser) return;
      const type = button.dataset.favoriteType;
      const id = button.dataset.favoriteId;
      const exists = favoriteRows.some(row => row.item_type === type && row.item_id === id);
      button.disabled = true;

      const result = exists
        ? await supabaseClient.from("favorites").delete().eq("user_id", currentUser.id).eq("item_type", type).eq("item_id", id)
        : await supabaseClient.from("favorites").insert({ user_id: currentUser.id, item_type: type, item_id: id });

      if (result.error) {
        showToast("Favori güncellenemedi. Supabase özellik SQL dosyasını uygulamalısın.");
        button.disabled = false;
        return;
      }

      await loadFavorites();
      renderFavorites();
      const loader = { letter: loadLetters, memory: loadMemories, photo: loadPhotos, media: loadPhotos, music: loadMusic }[type];
      if (loader) await loader();
    });
  });
}

async function loadFavorites() {
  const { data, error } = await supabaseClient
    .from("favorites")
    .select("id, user_id, item_type, item_id, created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    favoriteRows = [];
    favoritesList.innerHTML = '<p class="empty-state">Favoriler bölümü için güvenli Supabase tablosu hazırlanmalı.</p>';
    return;
  }
  favoriteRows = data || [];
}

function renderFavorites() {
  const rows = favoriteRows.map(row => {
    const item = favoriteCatalog.get(`${row.item_type}:${row.item_id}`);
    if (!item) return "";
    return `<article class="content-item" data-entry-type="favorite">
      <h3>♡ Sakladığımız bir favori</h3><p class="content-teaser">Bu içerik favorilerinde saklı. Ayrıntısını görmek için kendi klasörünü aç.</p>
      <div class="content-actions"><button type="button" data-jump-to="${escapeHtml(itemDomId(item.type, item.id))}">İçeriğe git</button>${favoriteButton(row.item_type, row.item_id)}</div>
    </article>`;
  }).filter(Boolean);
  favoritesList.innerHTML = rows.length ? rows.join("") : '<p class="empty-state">Henüz favori eklemedin. Beğendiğin mektup, anı, fotoğraf veya şarkının ♡ simgesine dokun.</p>';
  bindFavoriteButtons(favoritesList);
  favoritesList.querySelectorAll("[data-jump-to]").forEach(button => button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.jumpTo);
    const section = target?.closest(".collection-section");
    if (section) openCollection(section.id, target);
  }));
}

function applyCollectionFilters() {
  installCommentWidgets();
  const query = globalSearch.value.trim().toLocaleLowerCase("tr-TR");
  const type = typeFilter.value;
  const exactDate = dateFilter.value;
  document.querySelectorAll(".content-item[data-entry-type]").forEach(card => {
    const text = card.textContent.toLocaleLowerCase("tr-TR");
    const typeMatches = type === "all" || card.dataset.entryType === type;
    const queryMatches = !query || text.includes(query);
    const dateMatches = !exactDate || card.dataset.entryDate === exactDate;
    card.classList.toggle("is-filtered-out", !(typeMatches && queryMatches && dateMatches));
  });
  updateFolderCounts();
}

function updateFolderCounts() {
  const countVisible = id => document.querySelectorAll(`#${id} .content-item:not(.is-filtered-out)`).length;
  document.getElementById("letterFolderCount").textContent = `${countVisible("lettersList")} mektup`;
  document.getElementById("memoryFolderCount").textContent = `${countVisible("memoriesList")} anı`;
  document.getElementById("photoFolderCount").textContent = `${renderedMedia.filter(item => item.media_type !== "video").length} kare`;
  const videoCount = document.getElementById("videoFolderCount"); if (videoCount) videoCount.textContent = `${renderedMedia.filter(item => item.media_type === "video").length} video`;
  document.getElementById("musicFolderCount").textContent = `${countVisible("musicList")} şarkı`;
  document.getElementById("notificationFolderCount").textContent = `${notificationBadge.textContent || "0"} yeni`;
}

async function deleteOwnedItem(table, type, id, storagePath = "", bucket = "") {
  if (!currentUser || !window.confirm("Bu içeriği kalıcı olarak silmek istiyor musun?")) return;
  const { data, error } = await supabaseClient.from(table)
    .delete().eq("id", id).eq("created_by", currentUser.id).select("id").maybeSingle();
  if (error || !data) {
    showToast("İçerik silinemedi. Yalnızca ekleyen kişi silebilir.");
    return;
  }
  await supabaseClient.from("favorites").delete().eq("user_id", currentUser.id).eq("item_type", type).eq("item_id", id);
  let fileCleanupFailed = false;
  if (storagePath && bucket) {
    const { error: storageError } = await supabaseClient.storage.from(bucket).remove([storagePath]);
    fileCleanupFailed = Boolean(storageError);
  }
  showToast(fileCleanupFailed ? "İçerik silindi; dosya depodan kaldırılamadı." : "İçerik silindi.");
  favoriteCatalog.delete(`${type}:${id}`);
  await Promise.all([loadFavorites(), loadLetters(), loadMemories(), loadPhotos(), loadMusic(), loadSpecialDays()]);
  renderFavorites();
  applyCollectionFilters();
}

function bindDeleteButtons(container) {
  container.querySelectorAll("[data-delete-table]").forEach(button => {
    button.addEventListener("click", () => deleteOwnedItem(
      button.dataset.deleteTable,
      button.dataset.deleteType,
      button.dataset.deleteId,
      button.dataset.deletePath || "",
      button.dataset.deleteBucket || ""
    ));
  });
}

/* =========================================
   ROMANTİK AÇILIŞ VE LAMBA
========================================= */

const romanticMessages = [
  "Bazı dünyalar keşfedilmeyi bekler; benim en güzel keşfim sensin. ♡",
  "Aynı gökyüzüne bakmasak bile, kalbimiz aynı yerde buluşuyor.",
  "Seninle sıradan bir gün bile, saklamak istediğim bir anıya dönüşüyor.",
  "Bir ömür bazen tek bir gülüşün içine sığar.",
  "Dünyanın bütün ışıkları sönse de, sana giden yolu kalbim bulur.",
  "En sevdiğim yer bir şehir değil; yanında huzur bulduğum her yer.",
  "Bazı hikâyeler okunmaz, iki kişi tarafından her gün yeniden yazılır.",
  "Zaman geçsin; biriktirdiğimiz güzellikler hep bizimle kalsın.",
  "Kalbimin en güzel köşesinde, hep sana ayrılmış bir ışık var.",
  "Birlikteyken sessizlik bile en güzel şiire dönüşüyor.",
  "Sana rastlamak, hiç bilmediğim bir şarkının nakaratını ezbere bilmek gibi.",
  "Her gece yıldızlara bir dilek bıraksam, hepsi yine sana çıkar.",
  "Aşk bazen büyük sözler değil, küçük şeyleri birlikte saklamaktır.",
  "İyi ki yollarımız kesişmiş; iyi ki bu hikâyenin içindeyiz.",
  "Birlikte kurduğumuz bu küçük dünya, kocaman bir mutluluk.",
  "Gözlerin bir akşam, gülüşün sabah; ben ikisinde de evimdeyim.",
  "Sana ayırdığım yer kalbimde değil yalnızca; bütün yarınlarımda.",
  "Bazı insanlar eve benzer. Sen benim en güzel dönüş yolumsun.",
  "Bir anı daha, bir gülüş daha, bir ömürlük biz daha.",
  "Bu ışık her yandığında hatırla: burada seni bekleyen biri var. ♡"
];

const openingLandscapes = [
  { name: "Ay ışıklı gül bahçesi", url: "img/romantic-garden.png" },
  { name: "Lambalı bahçe sahnesi", url: "img/lambali-bahce.png" },
  { name: "Kutup ışıkları", url: "img/aurora-mountains.png", aurora: true },
  { name: "Buzlu göl aurorası", url: "img/frozen-lake.png", aurora: true },
  { name: "Karlı dağ evi", url: "img/winter-cabin.png", aurora: true },
  { name: "Kış gülleri", url: "img/frosted-roses.png", aurora: true }
];

function selectOpeningLandscape(index, remember = true) {
  const photo = openingLandscapes[index];
  if (!photo) return;
  const image = `url("${photo.url}")`;
  scene.style.setProperty("--opening-photo", image);
  const garden = scene.querySelector(".garden-scene");
  if (garden) {
    garden.style.setProperty("background-image", `linear-gradient(90deg,rgba(2,8,13,.18),rgba(3,8,16,.05) 52%,rgba(2,7,13,.28)),linear-gradient(180deg,rgba(2,7,12,.12),rgba(2,7,12,.18) 50%,rgba(2,7,12,.52)),${image}`, "important");
    garden.style.setProperty("background-size", "cover,cover,cover", "important");
    garden.style.setProperty("background-position", "center center,center center,center center", "important");
    garden.style.setProperty("background-repeat", "no-repeat,no-repeat,no-repeat", "important");
  }
  const picker = document.getElementById("openingPhotoPicker");
  picker?.style.setProperty("display", "block", "important");
  scene.dataset.photoIndex = String(index);
  scene.classList.toggle("aurora-active", Boolean(photo.aurora));
  document.getElementById("openingPhotoCurrent")?.replaceChildren(document.createTextNode(photo.name));
  setOpeningPhotoPickerOpen(false);
  openingPhotoOptions?.querySelectorAll("button").forEach((button, i) => {
    button.classList.toggle("is-selected", i === index);
    button.setAttribute("aria-pressed", String(i === index));
  });
  if (remember) {
    try { localStorage.setItem("opening-landscape-index-v2", String(index)); } catch {}
  }
}
function setOpeningPhotoPickerOpen(isOpen) {
  const panel = document.getElementById("openingPhotoPanel");
  const toggle = document.getElementById("openingPhotoToggle");
  const picker = document.getElementById("openingPhotoPicker");
  if (!panel || !toggle) return;
  panel.hidden = !isOpen;
  toggle.setAttribute("aria-expanded", String(isOpen));
  picker?.classList.toggle("is-open", isOpen);
}

function initOpeningGallery() {
  if (!openingPhotoOptions) return;
  const toggle = document.getElementById("openingPhotoToggle");
  toggle?.addEventListener("click", () => {
    const panel = document.getElementById("openingPhotoPanel");
    setOpeningPhotoPickerOpen(Boolean(panel?.hidden));
  });
  document.getElementById("closeOpeningPhotoPicker")?.addEventListener("click", () => setOpeningPhotoPickerOpen(false));
  setOpeningPhotoPickerOpen(false);
  openingPhotoOptions.innerHTML = openingLandscapes.map((photo, index) => `
    <button type="button" class="opening-photo-choice" data-photo-index="${index}" aria-label="${photo.name}" title="${photo.name}">
      <img src="${(photo.url.startsWith("http") ? photo.url.replace("w=2560", "w=320").replace("q=90", "q=75") : photo.url)}" alt="" loading="lazy">
      <span>${photo.name}</span>
    </button>
  `).join("");
  openingPhotoOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-photo-index]");
    if (button) selectOpeningLandscape(Number(button.dataset.photoIndex));
  });
  let saved = -1;
  try { saved = Number(localStorage.getItem("opening-landscape-index-v2")); } catch {}
  const selected = Number.isInteger(saved) && saved >= 0 && saved < openingLandscapes.length
    ? saved
    : 0;
  selectOpeningLandscape(selected);
  // Preload the full-size images so changing the scene feels immediate.
  openingLandscapes.forEach(photo => { const image = new Image(); image.src = photo.url; });
}

initOpeningGallery();

function lightUpWorld() {
  if (lampIsOn) return;

  lampIsOn = true;
  scene.classList.add("lit");

  pull.disabled = true;
  pullHint.style.opacity = "0";

  const shuffledMessages = [...romanticMessages].sort(() => Math.random() - 0.5);
  const selectedMessages = shuffledMessages.slice(0, 3);
  messageIndex = 0;
  romanticMessage.textContent = selectedMessages[0];
  romanticMessage.style.opacity = "1";

  messageTimer = setInterval(() => {
    messageIndex++;
    if (messageIndex >= selectedMessages.length) {
      clearInterval(messageTimer);
      return;
    }
    romanticMessage.style.opacity = "0";
    messageChangeTimer = setTimeout(() => {
      romanticMessage.textContent = selectedMessages[messageIndex];
      romanticMessage.style.opacity = "1";
    }, 900);
  }, 5200);
}

let pointerStartY = null;
let wasDragged = false;

pull.addEventListener("pointerdown", event => {
  if (lampIsOn) return;

  pointerStartY = event.clientY;
  wasDragged = false;

  pull.setPointerCapture(event.pointerId);
});

pull.addEventListener("pointerup", event => {
  if (lampIsOn || pointerStartY === null) return;

  const distance = event.clientY - pointerStartY;

  if (distance > 20) {
    wasDragged = true;
    lightUpWorld();
  }

  pointerStartY = null;
});

pull.addEventListener("click", () => {
  if (!lampIsOn && !wasDragged) {
    lightUpWorld();
  }

  wasDragged = false;
});

/* =========================================
   EKRAN GEÇİŞLERİ
========================================= */

function showDashboard() {
  scene.hidden = true;
  dashboard.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function showLogin() {
  dashboard.hidden = true;
  scene.hidden = false;

  scene.classList.remove("lit");

  login.hidden = false;
  resetSection.hidden = true;
  loginForm.style.display = "block";

  loginForm.reset();
  resetForm.reset();

  authMessage.textContent = "";

  lampIsOn = false;
  messageIndex = 0;

  pull.disabled = false;
  pullHint.style.opacity = "1";
  romanticMessage.style.opacity = "0";

  clearInterval(messageTimer);
  clearTimeout(messageChangeTimer);

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================
   GİRİŞ
========================================= */

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const username = emailInput.value.trim();
  const password = passwordInput.value;

  const submitButton = loginForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;
  authMessage.textContent = "Dünyamıza giriş yapılıyor...";

  try {
    const { data: loginData, error: loginError } =
      await supabaseClient.functions.invoke("username-log-n", {
        body: { username, password }
      });

    if (loginError || !loginData?.session) {
      authMessage.textContent =
        "Giriş başarısız: " +
        (loginData?.error || getErrorMessage(loginError));
      return;
    }

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.setSession({
        access_token: loginData.session.access_token,
        refresh_token: loginData.session.refresh_token
      });

    if (sessionError) {
      authMessage.textContent =
        "Oturum açılamadı: " + getErrorMessage(sessionError);
      return;
    }

    currentUser = sessionData.user;
    authMessage.textContent = "Hoş geldin! ❤️";
    await openUserWorld();

  } catch (error) {
    authMessage.textContent =
      "Bağlantı hatası: " + getErrorMessage(error);
  } finally {
    submitButton.disabled = false;
  }
});

/* =========================================
   ŞİFRE GÖSTER / GİZLE
========================================= */

togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";

  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "Gizle" : "Göster";

  togglePassword.setAttribute(
    "aria-label",
    isHidden ? "Şifreyi gizle" : "Şifreyi göster"
  );
});

/* =========================================
   ŞİFREMİ UNUTTUM - USER RESET
========================================= */

forgotPassword.addEventListener("click", async event => {
  event.preventDefault();

  const username = emailInput.value.trim();

  if (!username) {
    authMessage.textContent =
      "Önce kullanıcı adını yazmalısın.";

    emailInput.focus();
    return;
  }

  forgotPassword.style.pointerEvents = "none";

  authMessage.textContent =
    "Şifre sıfırlama bağlantısı gönderiliyor...";

  try {
    const { data, error } =
      await supabaseClient.functions.invoke(
        "user-reset",
        {
          body: {
            username: username
          }
        }
      );

    if (error) {
      console.error("user-reset hatası:", error);

      throw new Error(
        error.message || "İstek gönderilemedi."
      );
    }

    if (!data || !data.success) {
      throw new Error(
        data?.error || "Şifre sıfırlama başarısız."
      );
    }

    authMessage.textContent = data.message;

  } catch (error) {
    console.error("Şifre sıfırlama:", error);

    authMessage.textContent =
      "Hata: " + getErrorMessage(error);

  } finally {
    forgotPassword.style.pointerEvents = "auto";
  }
});

/* =========================================
   YENİ ŞİFRE BELİRLEME
========================================= */

resetForm.addEventListener("submit", async event => {
  event.preventDefault();

  const newPassword =
    document.getElementById("newPassword").value;

  const { error } = await supabaseClient.auth.updateUser({
    password: newPassword
  });

  if (error) {
    authMessage.textContent =
      "Şifre değiştirilemedi: " + getErrorMessage(error);
    return;
  }

  authMessage.textContent =
    "Şifren başarıyla yenilendi! ❤️";

  resetForm.reset();
  resetSection.hidden = true;
  loginForm.style.display = "block";
});

/* =========================================
   PROFİL VE PARTNER BİLGİLERİ
========================================= */

async function loadProfile() {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, username, display_name, partner_id")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Profil yüklenemedi:", error.message);

    userName.textContent = currentUser.email || "Hoş geldin";
    coupleNames.textContent = "Sen ♥ Ben";
    partnerStatus.textContent =
      "Profil bilgileri yüklenemedi.";
    return;
  }

  if (!data) {
    userName.textContent = currentUser.email || "Hoş geldin";
    coupleNames.textContent = "Sen ♥ Ben";
    partnerStatus.textContent =
      "Profil kaydı henüz oluşturulmamış.";
    return;
  }

  currentProfile = data;
  partnerProfile = null;

  const myName =
    data.username || data.display_name || "Sen";

  userName.textContent = myName;

  if (!data.partner_id) {
    coupleNames.textContent = `${myName} ♥ Sen`;
    partnerStatus.textContent =
      "Partner bağlantısı henüz yapılmadı. ❤️";
    return;
  }

  const { data: partner, error: partnerError } =
    await supabaseClient
      .from("profiles")
      .select("id, username, display_name")
      .eq("id", data.partner_id)
      .maybeSingle();

  if (partnerError || !partner) {
    coupleNames.textContent = `${myName} ♥ Partnerin`;
    partnerStatus.textContent =
      "Partner bağlantısı var; profil bilgisi görüntülenemiyor.";
    return;
  }

  partnerProfile = partner;

  const partnerName =
    partner.display_name || partner.username || "Partnerin";

  coupleNames.textContent = `${myName} ♥ ${partnerName}`;
  partnerStatus.textContent =
    "Birlikte oluşturduğumuz küçük dünyaya hoş geldiniz. ❤️";
}

/* =========================================
   KULLANICININ DÜNYASINI AÇ
========================================= */

async function openUserWorld() {
  installWorldThemePicker();
  const soundtrack = document.querySelector('.home-soundtrack');
  const musicSection = document.getElementById('musicSection');
  if (soundtrack && musicSection && !musicSection.contains(soundtrack)) musicSection.append(soundtrack);
  if (!currentUser) return;

  showDashboard();

  userName.textContent =
    currentUser.email || "Hoş geldin";

  await loadProfile();
  subscribeToSharedBackgroundMusic();

  const { error: reminderError } = await supabaseClient.rpc("create_upcoming_special_day_notifications");
  specialDayReminderFunctionAvailable = !reminderError;
  if (reminderError) console.info("Yaklaşan özel gün hatırlatmaları için özellik SQL dosyası gerekli:", reminderError.message);

  await Promise.all([
    loadLetters(),
    loadMemories(),
    loadPhotos(),
    loadMusic(),
    loadNotifications(),
    loadFavorites(),
    loadSpecialDays()
  ]);
  renderFavorites();
  updateFolderCounts();
  applyCollectionFilters();
  restoreDashboardRouteFromHash();
}

/* =========================================
   MEKTUPLARI YÜKLE
========================================= */

async function loadLetters() {
  lettersList.innerHTML =
    '<p class="empty-state">Mektuplar yükleniyor...</p>';

  const { data, error } = await supabaseClient
    .from("letters")
    .select("id, title, content, delivery_date, created_by, partner_id, is_shared, created_at, signature, font_style")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Mektuplar yüklenemedi:", error.message);

    lettersList.innerHTML =
      '<p class="empty-state">Mektuplar yüklenemedi: ' +
      escapeHtml(error.message) +
      "</p>";
    return;
  }

  const { data: readRows, error: readError } = await supabaseClient.from("letter_reads").select("letter_id").eq("user_id", currentUser.id);
  if (readError) console.info("Mektup okundu bilgisi alınamadı:", readError.message);
  readLetterIds = new Set((readRows || []).map(row => row.letter_id));

  // Partners may see only the existence and opening date of a locked letter.
  // The RPC returns no title or body; the underlying row remains protected by RLS.
  const { data: lockedEnvelopes, error: envelopeError } = await supabaseClient.rpc("list_locked_letter_envelopes");
  if (envelopeError) console.info("Kilitli mektup zarfları için Supabase SQL güncellemesi gerekli:", envelopeError.message);
  const lockedPlaceholders = (lockedEnvelopes || []).map(envelope => ({
    ...envelope,
    title: null,
    content: null,
    is_shared: true,
    is_locked_placeholder: true
  }));
  const visibleLetters = [...(data || []), ...lockedPlaceholders]
    .filter(letter => !isFutureDelivery(letter.delivery_date) || letter.created_by === currentUser?.id || letter.is_locked_placeholder)
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  if (visibleLetters.length === 0) {
    lettersList.innerHTML =
      '<p class="empty-state">Henüz mektup yok. İlk mektubu sen yaz. ♡</p>';
    applyCollectionFilters();
    return;
  }

  lettersList.innerHTML = visibleLetters.map(letter => {
    const date = letter.delivery_date || letter.created_at;
    const isLockedCapsule = isFutureDelivery(letter.delivery_date);
    const isUnread = !isLockedCapsule && letter.created_by !== currentUser?.id && !readLetterIds.has(letter.id);
    rememberFavoriteItem("letter", letter);

    const letterDate = escapeHtml(formatDate(date));
    const letterLabel = isLockedCapsule ? "Zaman kapsülü" : (isUnread ? "Yeni mektup" : "Sana bir mektup");
    const envelopeButton = isLockedCapsule
      ? '<button type="button" class="letter-envelope is-locked" disabled aria-label="Mektup ' + letterDate + ' tarihinde açılacak"><span class="letter-envelope-top"><small>ZAMAN KAPSÜLÜ</small><strong>Bir mektup seni bekliyor</strong><span>' + letterDate + ' tarihinde açılacak</span></span><span class="letter-envelope-flap"></span><span class="letter-envelope-seal">🔒</span></button>'
      : '<button type="button" class="letter-envelope" data-open-letter="' + escapeHtml(letter.id) + '" aria-label="Mektubu aç, ' + letterDate + '"><span class="letter-envelope-top"><small>' + (isUnread ? "YENİ MEKTUP" : "KÜÇÜK DÜNYAMIZDAN") + '</small><strong>' + letterLabel + '</strong><span>' + escapeHtml(getCreatorName(letter.created_by)) + ' · ' + letterDate + '</span></span><span class="letter-envelope-flap"></span><span class="letter-envelope-seal">♡</span><span class="letter-envelope-hint">Zarfı aç ♡</span></button>';
    return '<article class="content-item letter-envelope-card ' + (isLockedCapsule ? "future-capsule " : "") + (isUnread ? "letter-unread" : "") + '" id="' + escapeHtml(itemDomId("letter", letter.id)) + '" data-entry-type="letter" data-entry-date="' + escapeHtml(String(letter.delivery_date || letter.created_at || "").slice(0, 10)) + '">' +
      envelopeButton +
      '<div class="letter-envelope-meta"><span>' + escapeHtml(getCreatorName(letter.created_by)) + ' yazdı · ' + letterDate + (letter.delivery_date ? " · ZAMAN KAPSÜLÜ" : "") + '</span><span>' + (isLockedCapsule ? "🔒 Açılmayı bekliyor" : (isUnread ? "· YENİ MEKTUP" : (letter.is_shared ? "· PAYLAŞILAN MEKTUP" : "· ÖZEL MEKTUP"))) + '</span></div>' +
      '<div class="content-actions">' +
        (letter.is_locked_placeholder ? "" : favoriteButton("letter", letter.id)) +
        (letter.created_by === currentUser?.id ? '<button type="button" data-delete-table="letters" data-delete-type="letter" data-delete-id="' + escapeHtml(letter.id) + '">Sil</button>' : '') +
      '</div></article>'
  }).join("");
  bindFavoriteButtons(lettersList);
  bindDeleteButtons(lettersList);
  lettersList.querySelectorAll("[data-open-letter]").forEach(button => {
    button.addEventListener("click", () => {
      const letter = visibleLetters.find(item => String(item.id) === button.dataset.openLetter);
      if (letter && !isFutureDelivery(letter.delivery_date)) openLetterBook(letter);
    });
  });
  const capsuleReady = visibleLetters.find(letter => letter.delivery_date && !isFutureDelivery(letter.delivery_date));
  if (capsuleReady) {
    const key = `opened-capsule:${currentUser.id}:${capsuleReady.id}`;
    try {
      if (!localStorage.getItem(key)) {
        showToast(`Bir zaman kapsülünün açılma zamanı geldi: ${capsuleReady.title} ♡`);
        localStorage.setItem(key, "shown");
      }
    } catch { /* Takvim ve mektup listesi gizlilik ayarlarıyla da çalışmaya devam eder. */ }
  }
  applyCollectionFilters();
}

/* =========================================
   VINTAGE KİTAP MEKTUP OKUYUCU
========================================= */

async function openLetterBook(letter) {
  if (!letter || isFutureDelivery(letter.delivery_date)) {
    showToast("Bu mektup henüz açılmaya hazır değil. ♡");
    return;
  }

  document.getElementById("readerCoverTitle").textContent = letter.title || "Sana birkaç kelimem var";
  document.getElementById("readerTitle").textContent = letter.title || "Sevgili günlük";
  document.getElementById("readerDate").textContent = formatDate(letter.created_at);
  document.getElementById("readerContent").textContent = letter.content || "";
  document.getElementById("readerSignature").textContent = letter.signature || `Sevgiyle, ${getCreatorName(letter.created_by)} ♡`;

  const book = document.getElementById("vintageBook");
  const cover = document.getElementById("bookCover");
  book.classList.remove("opened");
  cover.setAttribute("aria-expanded", "false");
  cover.setAttribute("aria-label", "Mektup kitabını aç");
  document.getElementById("readerContent").classList.toggle("classic-writing", letter.font_style === "classic");
  document.getElementById("bookOpenHint").textContent = "Mektubunu okumak için kitabın kapağını aç";
  document.getElementById("letterReaderModal").showModal();
  if (letter.created_by !== currentUser?.id && !readLetterIds.has(letter.id)) {
    const { error } = await supabaseClient.from("letter_reads").upsert({ letter_id: letter.id, user_id: currentUser.id, read_at: new Date().toISOString() }, { onConflict: "letter_id,user_id" });
    if (!error) { readLetterIds.add(letter.id); const card = document.getElementById(itemDomId("letter", letter.id)); card?.classList.remove("letter-unread"); }
    else console.info("Mektup okundu bilgisi kaydedilemedi:", error.message);
  }
}

document.getElementById("bookCover").addEventListener("click", () => {
  const book = document.getElementById("vintageBook");
  const cover = document.getElementById("bookCover");
  const opened = book.classList.toggle("opened");
  cover.setAttribute("aria-expanded", String(opened));
  cover.setAttribute("aria-label", opened ? "Kitap açıldı" : "Mektup kitabını aç");
  document.getElementById("bookOpenHint").textContent = opened
    ? "Bu satırlar yalnızca ikinize ait. ♡"
    : "Mektubunu okumak için kitabın kapağını aç";
});

/* =========================================
   MEKTUP EKLE
========================================= */

letterForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const title =
    document.getElementById("letterTitle").value.trim();

  const content =
    document.getElementById("letterBody").value.trim();

  const deliveryDate =
    document.getElementById("letterDeliveryDate").value || null;

  const isShared =
    document.getElementById("letterShared").checked;

  if (!title || !content) {
    setFormMessage(
      "letterMessage",
      "Başlık ve mektup içeriğini doldur."
    );
    return;
  }

  const submitButton = letterForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;

  setFormMessage("letterMessage", "Mektup saklanıyor...");

  const { error } = await supabaseClient
    .from("letters")
    .insert({
      created_by: currentUser.id,
      partner_id: currentProfile?.partner_id || null,
      title,
      content,
      is_shared: isShared,
      delivery_date: deliveryDate ? `${deliveryDate}T00:00:00` : null,
      font_style: document.getElementById("letterFontStyle").value,
      signature: document.getElementById("letterSignature").value.trim() || null
    });

  submitButton.disabled = false;

  if (error) {
    setFormMessage(
      "letterMessage",
      "Mektup kaydedilemedi: " + getErrorMessage(error)
    );
    return;
  }

  letterForm.reset();
  document.getElementById("letterShared").checked = true;
  document.getElementById("letterDeliveryDate").value = "";
  document.getElementById("letterFontStyle").value = "handwritten";
  document.getElementById("letterSignature").value = "";

  document.getElementById("letterModal").close();

  showToast("Mektubun küçük dünyamıza eklendi. ❤️");

  await loadLetters();
});

/* =========================================
   ANILARI YÜKLE
========================================= */

async function loadMemories() {
  memoriesList.innerHTML =
    '<p class="empty-state">Anılar yükleniyor...</p>';

  const { data, error } = await supabaseClient
    .from("memories")
    .select("id, title, description, memory_date, created_by, partner_id, created_at, photo_path")
    .order("memory_date", { ascending: false });

  if (error) {
    console.error("Anılar yüklenemedi:", error.message);

    memoriesList.innerHTML =
      '<p class="empty-state">Anılar yüklenemedi: ' +
      escapeHtml(error.message) +
      "</p>";
    return;
  }

  if (!data || data.length === 0) {
    memoriesList.innerHTML =
      '<p class="empty-state">Henüz anı eklemedik. İlk anımızı oluşturalım. ♡</p>';
    return;
  }

  const memoryCards = await Promise.all(data.map(async memory => {
    rememberFavoriteItem("memory", memory);
    let photoMarkup = "";
    if (memory.photo_path) {
      const { data: signed } = await supabaseClient.storage.from(PHOTO_BUCKET).createSignedUrl(memory.photo_path, 3600);
      if (signed?.signedUrl) photoMarkup = '<img class="memory-photo" src="' + escapeHtml(signed.signedUrl) + '" alt="' + escapeHtml(memory.title || "Anı fotoğrafı") + '" loading="lazy">';
    }
    return `
    <article class="content-item memory-journal-entry" id="${escapeHtml(itemDomId("memory", memory.id))}" data-entry-type="memory" data-entry-date="${escapeHtml(String(memory.memory_date || memory.created_at || "").slice(0, 10))}">
      <span class="journal-date">${escapeHtml(formatDate(memory.memory_date))}</span>
      <h3>✧ ${escapeHtml(memory.title || "Kapalı bir anı")}</h3>
      <details class="memory-reveal"><summary>Anının hikâyesini oku</summary><p>${escapeHtml(memory.description || "Bu anıya henüz bir not eklenmemiş.")}</p>${photoMarkup}</details>
      <span class="content-meta content-author">${escapeHtml(getCreatorName(memory.created_by))} ekledi · ${escapeHtml(formatDate(memory.created_at))}</span>
      <div class="content-actions">${favoriteButton("memory", memory.id)}${memory.created_by === currentUser?.id ? `<button type="button" data-delete-table="memories" data-delete-type="memory" data-delete-id="${escapeHtml(memory.id)}" data-delete-path="${escapeHtml(memory.photo_path || "")}" data-delete-bucket="${PHOTO_BUCKET}">Sil</button>` : ""}</div>
    </article>
  `;
  }));
  memoriesList.innerHTML = memoryCards.join("");
  bindFavoriteButtons(memoriesList);
  bindDeleteButtons(memoriesList);
  applyCollectionFilters();
}

/* =========================================
   ANI EKLE
========================================= */

memoryForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const title =
    document.getElementById("memoryTitle").value.trim();

  const description =
    document.getElementById("memoryBody").value.trim();

  const memoryDate =
    document.getElementById("memoryDate").value || getLocalDate();

  if (!title) {
    setFormMessage(
      "memoryMessage",
      "Anının başlığını yaz."
    );
    return;
  }

  const submitButton = memoryForm.querySelector('button[type="submit"]');
  const photoFile = document.getElementById("memoryPhoto")?.files?.[0] || null;
  if (photoFile && (!photoFile.type.startsWith("image/") || photoFile.size > 10 * 1024 * 1024)) {
    setFormMessage("memoryMessage", "En fazla 10 MB boyutunda bir fotoğraf seç.");
    return;
  }
  submitButton.disabled = true;
  setFormMessage("memoryMessage", photoFile ? "Anı ve fotoğrafı saklıyorum..." : "Anı saklanıyor...");
  let photoPath = null;
  if (photoFile) {
    const extension = photoFile.name.split(".").pop().toLowerCase();
    const safeExtension = ["jpg","jpeg","png","webp"].includes(extension) ? extension : "jpg";
    photoPath = `${currentUser.id}/memories/${crypto.randomUUID()}.${safeExtension}`;
    const { error: uploadError } = await supabaseClient.storage.from(PHOTO_BUCKET).upload(photoPath, photoFile, { cacheControl:"3600", upsert:false, contentType:photoFile.type });
    if (uploadError) {
      submitButton.disabled = false;
      setFormMessage("memoryMessage", "Anı fotoğrafı yüklenemedi: " + getErrorMessage(uploadError));
      return;
    }
  }
  const { error } = await supabaseClient.from("memories").insert({
    created_by: currentUser.id, partner_id: currentProfile?.partner_id || null,
    title, description, memory_date: memoryDate, photo_path: photoPath
  });
  submitButton.disabled = false;
  if (error) {
    if (photoPath) await supabaseClient.storage.from(PHOTO_BUCKET).remove([photoPath]);
    setFormMessage("memoryMessage", "Anı kaydedilemedi: " + getErrorMessage(error));
    return;
  }

  memoryForm.reset();

  document.getElementById("memoryModal").close();

  showToast("Güzel bir anı daha saklandı. ✧");

  await loadMemories();
});

/* =========================================
   FOTOĞRAFLARI YÜKLE
========================================= */

async function loadPhotos() {
  photosList.innerHTML = '<p class="empty-state">Albüm rafımız hazırlanıyor...</p>';
  if (videosList) videosList.innerHTML = '<p class="empty-state">Video arşivi hazırlanıyor...</p>';
  const [legacyResult, mediaResult, albumResult] = await Promise.all([
    supabaseClient.from("photos").select("id, created_by, partner_id, storage_path, caption, created_at").order("created_at", { ascending: false }),
    supabaseClient.from("couple_media").select("id, created_by, partner_id, media_type, storage_path, caption, media_date, created_at, album_id").order("created_at", { ascending: false }),
    supabaseClient.from("photo_albums").select("id, title, description, created_by, partner_id, created_at").order("created_at", { ascending: false })
  ]);
  const warnings = [];
  if (legacyResult.error) warnings.push("Eski fotoğraflar yüklenemedi.");
  if (mediaResult.error) warnings.push("Fotoğraf ve video kayıtları yüklenemedi: " + mediaResult.error.message);
  if (albumResult.error) warnings.push("Albüm listesi yüklenemedi: " + albumResult.error.message);
  photoAlbums = albumResult.data || [];
  const legacy = legacyResult.data || [];
  const media = mediaResult.data || [];
  const entries = [];
  for (const photo of legacy) {
    const { data } = await supabaseClient.storage.from(PHOTO_BUCKET).createSignedUrl(photo.storage_path, 3600);
    if (data?.signedUrl) entries.push({ ...photo, type: "legacy", media_type: "image", album_id: null, url: data.signedUrl });
  }
  for (const item of media) {
    const { data } = await supabaseClient.storage.from("couple-media").createSignedUrl(item.storage_path, 3600);
    if (data?.signedUrl) entries.push({ ...item, type: "media", url: data.signedUrl });
  }
  renderedMedia = entries;
  const albumSelect = document.getElementById("photoAlbum");
  if (albumSelect) albumSelect.innerHTML = '<option value="">Albüm seç</option>' + photoAlbums.map(a => '<option value="' + escapeHtml(a.id) + '">' + escapeHtml(a.title) + '</option>').join("");
  renderPhotoAlbumLibrary(warnings);
  renderVideoArchive();
  bindFavoriteButtons(photosList); bindDeleteButtons(photosList);
  bindFavoriteButtons(videosList); bindDeleteButtons(videosList);
  applyCollectionFilters();
}

function renderPhotoAlbumLibrary(warnings = []) {
  const items = renderedMedia.filter(item => item.media_type !== "video");
  const makeAlbumPreview = albumItems => {
    const picks = albumItems.filter(item => item.url).slice(0, 2);
    return '<span class="album-luxe-preview-spread">' +
      (picks[0] ? '<span class="album-luxe-preview-page"><img src="' + escapeHtml(picks[0].url) + '" alt="" loading="lazy"></span>' : '<span class="album-luxe-preview-page album-luxe-preview-empty">♡</span>') +
      (picks[1] ? '<span class="album-luxe-preview-page"><img src="' + escapeHtml(picks[1].url) + '" alt="" loading="lazy"></span>' : '<span class="album-luxe-preview-page album-luxe-preview-empty">✧</span>') +
      '<span class="album-luxe-preview-seam"></span></span>';
  };
  const cards = photoAlbums.map(album => {
    const albumItems = items.filter(item => item.album_id === album.id);
    return '<button class="album-luxe-cover" type="button" data-open-album="' + escapeHtml(album.id) + '">' +
      '<span class="album-luxe-cover-frame"><span class="album-luxe-title">Küçük Dünyamız</span>' +
      makeAlbumPreview(albumItems) +
      '<span class="album-luxe-name">' + escapeHtml(album.title) + '</span><span class="album-luxe-ornament">❧</span></span>' +
      '<span class="album-luxe-meta"><strong>' + escapeHtml(album.title) + '</strong><small>' + albumItems.length + ' fotoğraf · ' + escapeHtml(album.description || "Birlikte biriktirdiklerimiz") + '</small><em>♧ Albümü Aç</em></span></button>';
  });
  const loose = items.filter(item => !item.album_id);
  cards.push('<button class="album-luxe-cover" type="button" data-open-album="__loose"><span class="album-luxe-cover-frame"><span class="album-luxe-title">Küçük Dünyamız</span>' + makeAlbumPreview(loose) + '<span class="album-luxe-name">İlk anılarımız</span><span class="album-luxe-ornament">❧</span></span><span class="album-luxe-meta"><strong>İlk anılarımız</strong><small>' + loose.length + ' fotoğraf · Albümsüz ve eski fotoğraflar</small><em>♧ Albümü Aç</em></span></button>');
  photosList.innerHTML = (warnings.length ? '<p class="photo-load-warning">' + warnings.map(escapeHtml).join(" ") + '</p>' : '') +
    '<div class="album-luxe-intro"><span>♡ BİRLİKTE BİRİKTİRDİKLERİMİZ ♡</span><h3>Hatıra Kitaplığımız</h3><p>Her sayfasında bize ait bir anı saklı.</p></div><div class="album-luxe-library">' + cards.join("") + '</div>';
  photosList.querySelectorAll("[data-open-album]").forEach(button => button.addEventListener("click", () => renderPhotoAlbum(button.dataset.openAlbum)));
}
function renderPhotoAlbum(albumId, page = 0, editMode = false) {
  activeAlbumId = albumId;
  const album = photoAlbums.find(item => item.id === albumId);
  const title = album?.title || "İlk anılarımız";
  let items = renderedMedia.filter(item => item.media_type !== "video" && (albumId === "__loose" ? !item.album_id : item.album_id === albumId));
  const orderKey = "kucuk-dunyamiz-photo-order-" + albumId;
  let savedOrder = [];
  try { savedOrder = JSON.parse(localStorage.getItem(orderKey) || "[]"); } catch (_) {}
  const rank = new Map(savedOrder.map((id, index) => [String(id), index]));
  items.sort((a, b) => {
    const ar = rank.has(String(a.id)) ? rank.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
    const br = rank.has(String(b.id)) ? rank.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
    return ar - br;
  });
  const totalPages = Math.max(1, items.length);
  const pageNumber = Math.min(Math.max(0, page), Math.max(0, totalPages - 1));
  const currentItem = items[pageNumber];
  const photoCard = item => {
    rememberFavoriteItem(item.type === "legacy" ? "photo" : "media", { ...item, title: item.caption || "Bir fotoğrafımız" });
    const date = item.media_date || item.created_at;
    return '<article id="' + escapeHtml(itemDomId(item.type === "legacy" ? "photo" : "media", item.id)) + '" class="album-print content-item" data-comment-type="' + (item.type === "legacy" ? "photos" : "couple_media") + '" data-comment-id="' + escapeHtml(item.id) + '" data-entry-type="photo" data-entry-date="' + escapeHtml(String(date || "").slice(0,10)) + '">' +
      '<button class="album-photo-open" type="button" data-photo-url="' + escapeHtml(item.url) + '" data-photo-caption="' + escapeHtml(item.caption || "♡") + '"><img src="' + escapeHtml(item.url) + '" alt="' + escapeHtml(item.caption || "Bir anımız") + '" loading="lazy"><span>⤢</span></button>' +
      '<p class="album-print-caption">' + escapeHtml(item.caption || "Bir anımız") + '</p><small>' + escapeHtml(getCreatorName(item.created_by)) + ' · ' + escapeHtml(formatDate(date)) + '</small>' +
      '<div class="content-actions">' + favoriteButton(item.type === "legacy" ? "photo" : "media", item.id) +
      (item.created_by === currentUser?.id ? '<button type="button" data-delete-table="' + (item.type === "legacy" ? "photos" : "couple_media") + '" data-delete-type="' + (item.type === "legacy" ? "photo" : "media") + '" data-delete-id="' + escapeHtml(item.id) + '" data-delete-path="' + escapeHtml(item.storage_path) + '" data-delete-bucket="' + (item.type === "legacy" ? PHOTO_BUCKET : "couple-media") + '">Sil</button>' : '') + '</div></article>';
  };
  const editor = editMode ? '<p class="album-reorder-hint">Fotoğrafları tutup sürükleyerek sırala. Sıralama bu cihazda saklanır. ♡</p><div class="album-reorder-grid">' + items.map((item,index) =>
    '<div class="album-reorder-item" draggable="true" data-reorder-id="' + escapeHtml(item.id) + '"><span class="album-reorder-number">' + (index + 1) + '</span><img src="' + escapeHtml(item.url) + '" alt="" loading="lazy"><span class="album-reorder-caption">' + escapeHtml(item.caption || "Anımız") + '</span><span class="album-reorder-grip">⠿ Sürükle</span></div>'
  ).join("") + '</div>' : "";
  const book=currentItem?'<div class="album-luxe-book"><div class="album-luxe-page album-luxe-page-left">' + photoCard(currentItem) + '</div><div class="album-luxe-gutter"></div><div class="album-luxe-page album-luxe-page-right" id="albumCommentsPage"><div class="album-page-flower">❧</div><div class="album-page-heading">♡ Birbirinize not bırakın ♡</div><div class="album-page-subtitle">Bu anının yanına küçük bir iz bırak.</div></div></div>':'<div class="album-luxe-book album-luxe-empty"><div class="album-luxe-page album-luxe-page-left">İlk fotoğrafımızı buraya koyalım ♡</div><div class="album-luxe-gutter"></div><div class="album-luxe-page album-luxe-page-right">Bu sayfalar birlikte doldurulmayı bekliyor.</div></div>';
  photosList.innerHTML='<div class="album-open-toolbar album-luxe-toolbar"><button type="button" class="soft-button" id="albumBackButton">← Albümlere dön</button><div><span class="eyebrow">BİZİM HATIRA KİTABIMIZ</span><h3>' + escapeHtml(title) + '</h3></div><button type="button" class="soft-button" id="albumReorderToggle">' + (editMode?"Kitap görünümüne dön":"Fotoğrafları sırala ↕") + '</button></div>'+(editMode?editor:(items.length?'<div class="album-luxe-pagination"><button type="button" class="album-luxe-arrow" data-album-page="' + (pageNumber-1) + '"' + (pageNumber===0?' disabled':'') + '>‹</button><span>' + (pageNumber+1) + ' / ' + totalPages + '</span><button type="button" class="album-luxe-arrow" data-album-page="' + (pageNumber+1) + '"' + (pageNumber>=totalPages-1?' disabled':'') + '>›</button></div>'+book:book));
  document.getElementById("albumBackButton").addEventListener("click", () => renderPhotoAlbumLibrary());
  document.getElementById("albumReorderToggle").addEventListener("click", () => renderPhotoAlbum(activeAlbumId, pageNumber, !editMode));
  photosList.querySelectorAll("[data-album-page]").forEach(button => button.addEventListener("click", () => renderPhotoAlbum(activeAlbumId, Number(button.dataset.albumPage))));
  if (editMode) {
    let dragged = null;
    const grid = photosList.querySelector(".album-reorder-grid");
    grid?.querySelectorAll("[data-reorder-id]").forEach(card => {
      card.addEventListener("dragstart", event => { dragged = card; card.classList.add("is-dragging"); event.dataTransfer.effectAllowed = "move"; });
      card.addEventListener("dragend", () => { card.classList.remove("is-dragging"); grid.querySelectorAll(".is-drop-target").forEach(el => el.classList.remove("is-drop-target")); });
      card.addEventListener("dragover", event => { event.preventDefault(); if (dragged && dragged !== card) card.classList.add("is-drop-target"); });
      card.addEventListener("dragleave", () => card.classList.remove("is-drop-target"));
      card.addEventListener("drop", event => {
        event.preventDefault(); card.classList.remove("is-drop-target");
        if (!dragged || dragged === card) return;
        const nodes = [...grid.querySelectorAll("[data-reorder-id]")];
        const from = nodes.indexOf(dragged), to = nodes.indexOf(card);
        if (from < to) card.after(dragged); else card.before(dragged);
        const ids = [...grid.querySelectorAll("[data-reorder-id]")].map(el => el.dataset.reorderId);
        try { localStorage.setItem(orderKey, JSON.stringify(ids)); } catch (_) {}
        dragged = null;
        grid.querySelectorAll(".album-reorder-number").forEach((el,index) => el.textContent = String(index + 1));
      });
    });
  }
  bindFavoriteButtons(photosList); bindDeleteButtons(photosList);
  applyCollectionFilters();
  const commentsPage = document.getElementById("albumCommentsPage");
  const commentWidget = photosList.querySelector(".album-print .comment-widget");
  if (commentsPage && commentWidget) {
    commentsPage.querySelectorAll(".album-page-flower,.album-page-heading,.album-page-subtitle").forEach(el => el.remove());
    commentsPage.append(commentWidget);
  }
  const spread = photosList.querySelector(".album-luxe-book");
  if (spread) spread.classList.add("album-luxe-ready");
}

function renderVideoArchive() {
  if (!videosList) return;
  const videos = renderedMedia.filter(item => item.media_type === "video");
  videosList.innerHTML = videos.length ? videos.map(item => {
    rememberFavoriteItem("media", { ...item, title: item.caption || "Bir videomuz" });
    return '<article id="' + escapeHtml(itemDomId("media", item.id)) + '" class="video-memory-card content-item" data-comment-type="couple_media" data-comment-id="' + escapeHtml(item.id) + '" data-entry-type="media" data-entry-date="' + escapeHtml(String(item.media_date || item.created_at || "").slice(0,10)) + '">' +
      '<div class="video-memory-player"><video src="' + escapeHtml(item.url) + '" controls playsinline preload="metadata" aria-label="' + escapeHtml(item.caption || "Anı videosu") + '"></video></div>' +
      '<div class="video-memory-copy"><span class="eyebrow">HAREKETLİ ANI</span><h3>' + escapeHtml(item.caption || "Birlikte geçirdiğimiz bir an") + '</h3><p>' + escapeHtml(getCreatorName(item.created_by)) + ' · ' + escapeHtml(formatDate(item.media_date || item.created_at)) + '</p>' +
      '<div class="content-actions">' + favoriteButton("media", item.id) + (item.created_by === currentUser?.id ? '<button type="button" data-delete-table="couple_media" data-delete-type="media" data-delete-id="' + escapeHtml(item.id) + '" data-delete-path="' + escapeHtml(item.storage_path) + '" data-delete-bucket="couple-media">Sil</button>' : '') + '</div></div></article>';
  }).join("") : '<p class="empty-state">Henüz video eklememişiz. Birlikte çektiğimiz bir anı buraya saklayalım. ♡</p>';
  bindFavoriteButtons(videosList); bindDeleteButtons(videosList);
}
/* =========================================
   ŞARKILARIMIZ
========================================= */

function getMusicPlatform(value) {
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be" || host.endsWith("youtube.com")) return "YouTube";
    if (host.endsWith("spotify.com")) return "Spotify";
    if (host.endsWith("soundcloud.com")) return "SoundCloud";
    return host;
  } catch {
    return "Bağlantı";
  }
}

function getSharedBackgroundTracks() {
  const userId = currentUser?.id;
  const partnerId = currentProfile?.partner_id;
  if (!userId || !partnerId) return [];
  return availableMusicRows.filter(song => song.storage_path &&
    ((song.created_by === userId && song.partner_id === partnerId) ||
     (song.created_by === partnerId && song.partner_id === userId)));
}

async function loadBackgroundMusicOptions() {
  if (!backgroundMusicSelect) return;
  const tracks = getSharedBackgroundTracks();
  backgroundMusicSelect.replaceChildren(new Option("Ortak MP3 seçin", ""));
  tracks.forEach(song => {
    const label = song.artist ? `${song.title} — ${song.artist}` : song.title;
    backgroundMusicSelect.add(new Option(label, song.id));
  });
  backgroundMusicSelect.disabled = tracks.length === 0;

  if (!currentProfile?.partner_id) {
    backgroundMusicStatus.textContent = "Ortak fon müziği için önce partner hesabı bağlanmalı.";
    return;
  }
  if (!tracks.length) {
    backgroundMusicStatus.textContent = "Henüz ortak MP3 yok. Müzik ekleyip partnerinle paylaşabilirsin.";
    backgroundMusicPlayer.pause();
    backgroundMusicPlayer.removeAttribute("src");
    backgroundMusicPlayer.load();
    return;
  }

  const { data: selectedId, error } = await supabaseClient.rpc("get_couple_background_music");
  if (error) {
    backgroundMusicStatus.textContent = "Ortak müzik ayarı için Supabase güncellemesi gerekli.";
    console.info("Ortak fon müziği ayarı yüklenemedi:", error.message);
    return;
  }
  backgroundMusicSelect.value = tracks.some(song => song.id === selectedId) ? selectedId : "";
  if (!selectedId || !backgroundMusicSelect.value) {
    backgroundMusicStatus.textContent = "Bir MP3 seç; seçimin partnerinle ortak olacak.";
    backgroundMusicPlayer.pause();
    backgroundMusicPlayer.removeAttribute("src");
    backgroundMusicPlayer.load();
    return;
  }

  const selectedSong = tracks.find(song => song.id === selectedId);
  const { data: signed, error: signedError } = await supabaseClient.storage
    .from("couple-media").createSignedUrl(selectedSong.storage_path, 3600);
  if (signedError || !signed?.signedUrl) {
    backgroundMusicStatus.textContent = "Seçili MP3 açılamadı. Müzik dosyasını yeniden yüklemeyi dene.";
    return;
  }
  if (backgroundMusicPlayer.src !== signed.signedUrl) backgroundMusicPlayer.src = signed.signedUrl;
  backgroundMusicStatus.textContent = "Ortak şarkınız hazır. Çalmak için oynat düğmesine bas.";
}

async function saveSharedBackgroundMusicSelection() {
  const selectedId = backgroundMusicSelect.value || null;
  backgroundMusicSelect.disabled = true;
  backgroundMusicStatus.textContent = "Ortak müzik seçimi kaydediliyor...";
  const { error } = await supabaseClient.rpc("set_couple_background_music", { p_music_id: selectedId });
  backgroundMusicSelect.disabled = false;
  if (error) {
    backgroundMusicStatus.textContent = "Seçim kaydedilemedi. Supabase ortak müzik güncellemesini çalıştır.";
    console.error("Ortak fon müziği kaydedilemedi:", error.message);
    return;
  }
  await loadBackgroundMusicOptions();
}

function subscribeToSharedBackgroundMusic() {
  if (backgroundMusicChannel) {
    supabaseClient.removeChannel(backgroundMusicChannel);
    backgroundMusicChannel = null;
  }
  if (!currentUser || !currentProfile?.partner_id) return;
  backgroundMusicChannel = supabaseClient
    .channel(`shared-background-music-${currentUser.id}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "couple_background_settings" }, payload => {
      const row = payload.new || payload.old;
      if (row?.user_low === currentUser.id || row?.user_high === currentUser.id) loadMusic();
    })
    .subscribe();
}

async function loadMusic() {
  musicList.innerHTML = '<p class="empty-state">Şarkılar yükleniyor...</p>';

  const { data, error } = await supabaseClient
    .from("music")
    .select("id, title, artist, source_type, platform, url, storage_path, caption, created_by, partner_id, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Şarkılar yüklenemedi:", error.message);
    musicList.innerHTML = `<p class="empty-state">Şarkılar yüklenemedi: ${escapeHtml(error.message)}</p>`;
    availableMusicRows = [];
    await loadBackgroundMusicOptions();
    return;
  }

  availableMusicRows = data || [];
  await loadBackgroundMusicOptions();

  if (!data?.length) {
    musicList.innerHTML = '<p class="empty-state">Henüz şarkı eklemedik. İlk şarkımızı saklayalım. ♫</p>';
    return;
  }

  const cards = await Promise.all(data.map(async song => {
    let safeUrl = "";
    try {
      const parsed = new URL(song.url);
      if (parsed.protocol === "https:") safeUrl = parsed.href;
    } catch {
      // Bozuk bağlantıları tıklanabilir olarak göstermiyoruz.
    }

    const isMine = song.created_by === currentUser?.id;
    const visibility = (song.partner_id === currentUser?.id || song.partner_id === currentProfile?.partner_id) && song.partner_id
      ? "Birlikte"
      : "Kişisel";
    let audioMarkup = "";
    if (song.storage_path) {
      const { data: signedData } = await supabaseClient.storage
        .from("couple-media").createSignedUrl(song.storage_path, 3600);
      if (signedData?.signedUrl) audioMarkup = `<audio controls preload="none" src="${escapeHtml(signedData.signedUrl)}">Tarayıcın ses oynatmayı desteklemiyor.</audio>`;
    }
    rememberFavoriteItem("music", song);

    return `
      <article class="content-item music-item" id="${escapeHtml(itemDomId("music", song.id))}" data-entry-type="music" data-entry-date="${escapeHtml(String(song.created_at || "").slice(0, 10))}">
        <div class="vinyl-stage">
          <div class="vinyl-record" aria-hidden="true"><span class="vinyl-label">♡</span></div>
          <div class="vinyl-copy"><span class="eyebrow">BİZİM PLAĞIMIZ</span><h3>${escapeHtml(song.title || "Bizim şarkımız")}</h3><p>${escapeHtml(song.artist || "Birlikte dinlediğimiz ezgi")}</p><span class="vinyl-status">${visibility} · ${escapeHtml(formatDate(song.created_at))}</span></div>
        </div>
        <div class="music-item-heading">
          <span class="content-meta content-author">${escapeHtml(getCreatorName(song.created_by))} ekledi</span>
          ${isMine ? `<button type="button" data-delete-table="music" data-delete-type="music" data-delete-id="${escapeHtml(song.id)}" data-delete-path="${escapeHtml(song.storage_path || "")}" data-delete-bucket="couple-media">Sil</button>` : ""}
        </div>
        ${audioMarkup ? `<div class="vinyl-audio-wrap">${audioMarkup}</div>` : ""}
        ${safeUrl ? `<a class="music-link vinyl-open-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">Şarkıyı dinle ↗</a>` : '<span class="content-meta">Bağlantı kullanılamıyor</span>'}
        ${song.caption ? `<details class="memory-reveal"><summary>Bu şarkının hikâyesini oku</summary><p>${escapeHtml(song.caption)}</p></details>` : ""}
        <div class="content-actions">${favoriteButton("music", song.id)}</div>
      </article>
    `;
  }));
  musicList.innerHTML = cards.join("");
  bindFavoriteButtons(musicList);
  bindDeleteButtons(musicList);
  applyCollectionFilters();
}

musicForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;

  const title = document.getElementById("musicTitle").value.trim();
  const artist = document.getElementById("musicArtist").value.trim();
  const url = document.getElementById("musicUrl").value.trim();
  const caption = document.getElementById("musicCaption").value.trim();
  const shareWithPartner = document.getElementById("musicShared").checked;
  const file = document.getElementById("musicFile").files[0];
  const message = document.getElementById("musicMessage");
  let parsedUrl;

  if (!file) {
    try {
      parsedUrl = new URL(url);
    } catch {
      message.textContent = "Güvenli bir HTTPS bağlantısı ekle veya MP3 dosyası seç.";
      return;
    }
    if (parsedUrl.protocol !== "https:") {
      message.textContent = "Güvenli (https) bir şarkı bağlantısı kullan.";
      return;
    }
  } else if (file.type !== "audio/mpeg" || file.size > 15 * 1024 * 1024) {
    message.textContent = "En fazla 15 MB boyutunda bir MP3 dosyası seç.";
    return;
  }

  if (shareWithPartner && !currentProfile?.partner_id) {
    message.textContent = "Şarkıyı paylaşmak için önce partner bağlantısı kurulmalı.";
    return;
  }

  const submitButton = musicForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  message.textContent = "Şarkı saklanıyor...";

  let storagePath = null;
  if (file) {
    storagePath = `${currentUser.id}/music/${crypto.randomUUID()}.mp3`;
    const { error: uploadError } = await supabaseClient.storage.from("couple-media").upload(storagePath, file, {
      cacheControl: "3600", upsert: false, contentType: "audio/mpeg"
    });
    if (uploadError) {
      submitButton.disabled = false;
      message.textContent = "MP3 yüklenemedi: " + getErrorMessage(uploadError);
      return;
    }
  }

  const { error } = await supabaseClient.from("music").insert({
    created_by: currentUser.id,
    partner_id: shareWithPartner ? currentProfile.partner_id : null,
    title,
    artist: artist || null,
    source_type: file ? "upload" : "link",
    platform: file ? "Dosya" : getMusicPlatform(url),
    url: file ? null : url,
    storage_path: storagePath,
    caption: caption || null
  });

  submitButton.disabled = false;
  if (error) {
    if (storagePath) await supabaseClient.storage.from("couple-media").remove([storagePath]);
    message.textContent = "Şarkı kaydedilemedi: " + getErrorMessage(error);
    return;
  }

  musicForm.reset();
  document.getElementById("musicShared").checked = Boolean(currentProfile?.partner_id);
  document.getElementById("musicModal").close();
  showToast("Şarkı küçük dünyamıza eklendi. ♫");
  await loadMusic();
});

/* =========================================
   BİLDİRİMLER
========================================= */

async function loadNotifications() {
  notificationsList.innerHTML = '<p class="empty-state">Bildirimler yükleniyor...</p>';

  const { data, error } = await supabaseClient
    .from("notifications")
    .select("id, recipient_id, actor_id, item_type, item_id, title, message, is_read, created_at, read_at")
    .eq("recipient_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Bildirimler yüklenemedi:", error.message);
    notificationsList.innerHTML = `<p class="empty-state">Bildirimler yüklenemedi: ${escapeHtml(error.message)}</p>`;
    notificationBadge.hidden = true;
    return;
  }

  const unreadCount = (data || []).filter(notification => !notification.is_read).length;
  notificationBadge.textContent = String(unreadCount);
  notificationBadge.hidden = unreadCount === 0;
  updateFolderCounts();

  if (!data?.length) {
    notificationsList.innerHTML = '<p class="empty-state">Şimdilik yeni bir bildirim yok. ❤️</p>';
    return;
  }

  notificationsList.innerHTML = data.map(notification => `
    <article class="content-item notification-item ${notification.is_read ? "" : "is-unread"}" data-entry-type="notification">
      <div class="music-item-heading">
        <div>
          <h3>♡ Yeni bir haberimiz var</h3>
          <span class="content-meta">${escapeHtml(formatDate(notification.created_at))}${notification.item_type ? ` · ${escapeHtml(notification.item_type)}` : ""}</span>
        </div>
        <div class="content-actions">
          ${notification.is_read ? '<span class="content-meta">Okundu</span>' : `<button type="button" data-open-notification="${escapeHtml(notification.id)}" data-item-type="${escapeHtml(notification.item_type)}" data-item-id="${escapeHtml(notification.item_id)}">İçeriği aç</button>`}
          ${notification.actor_id === currentUser?.id ? `<button type="button" data-delete-notification="${escapeHtml(notification.id)}">Sil</button>` : ""}
        </div>
      </div>
      ${notification.message ? `<details class="memory-reveal notification-reveal"><summary>Bildirim ayrıntısını aç</summary><p>${escapeHtml(notification.message)}</p></details>` : ""}
    </article>
  `).join("");

  notificationsList.querySelectorAll("[data-open-notification]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!currentUser) return;
      button.disabled = true;
      const { error: updateError } = await supabaseClient.from("notifications")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("id", button.dataset.openNotification).eq("recipient_id", currentUser.id);

      if (updateError) {
        showToast("Bildirim güncellenemedi: " + getErrorMessage(updateError));
        button.disabled = false;
        return;
      }
      await loadNotifications();
      const type = button.dataset.itemType;
      const candidates = [itemDomId(type, button.dataset.itemId)];
      if (type === "photo" || type === "media") candidates.push(itemDomId("media", button.dataset.itemId), itemDomId("photo", button.dataset.itemId));
      let target = candidates.map(id => document.getElementById(id)).find(Boolean);
      if (!target && (type === "media" || type === "photo")) {
        const entry = renderedMedia.find(item => String(item.id) === String(button.dataset.itemId));
        if (entry?.media_type === "video") {
          openCollection("videosSection");
          target = document.getElementById(itemDomId("media", entry.id));
        } else if (entry) {
          openCollection("photosSection");
          renderPhotoAlbum(entry.album_id || "__loose");
          target = document.getElementById(itemDomId(entry.type === "legacy" ? "photo" : "media", entry.id));
        }
      }
      if (target) {
        const section = target.closest(".collection-section");
        if (section) openCollection(section.id, target);
      } else showToast("İlgili içerik artık görünmüyor.");
    });
  });

  notificationsList.querySelectorAll("[data-delete-notification]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!window.confirm("Bu bildirimi silmek istiyor musun?")) return;
      const { error: deleteError } = await supabaseClient.from("notifications").delete()
        .eq("id", button.dataset.deleteNotification).eq("actor_id", currentUser.id);
      if (deleteError) showToast("Bildirim silinemedi: " + getErrorMessage(deleteError));
      else await loadNotifications();
    });
  });
}

function nextSpecialDayOccurrence(day) {
  const source = String(day.event_date).slice(0, 10);
  const [year, month, date] = source.split("-").map(Number);
  const today = new Date(`${getLocalDate()}T00:00:00`);
  const dayOfMonth = targetYear => Math.min(date, new Date(targetYear, month, 0).getDate());
  let next = new Date(year, month - 1, dayOfMonth(year));
  if (day.is_annual && next < today) next = new Date(today.getFullYear() + 1, month - 1, dayOfMonth(today.getFullYear() + 1));
  return next;
}

async function loadSpecialDays() {
  specialDaysList.innerHTML = '<p class="empty-state">Takvim yükleniyor...</p>';
  const { data, error } = await supabaseClient.from("couple_special_days")
    .select("id, created_by, partner_id, title, category, event_date, is_annual, description, created_at")
    .order("event_date", { ascending: true });

  if (error) {
    specialDaysList.innerHTML = '<p class="empty-state">Takvim için özellik SQL dosyasını Supabase’te uygulamak gerekiyor.</p>';
    return;
  }
  if (!data?.length) {
    specialDaysList.innerHTML = '<p class="empty-state">Takvimimize henüz özel bir gün eklemedik. ♡</p>';
    return;
  }

  const today = new Date(`${getLocalDate()}T00:00:00`);
  const days = data.map(day => ({ ...day, nextDate: nextSpecialDayOccurrence(day) }))
    .sort((a, b) => a.nextDate - b.nextDate);
  const nearest = days.find(day => {
    const difference = Math.round((day.nextDate - today) / 86400000);
    return difference >= 0 && difference <= 7;
  });
  if (nearest && !specialDayReminderFunctionAvailable) {
    const key = `special-day-reminder:${currentUser.id}:${nearest.id}:${getLocalDate()}`;
    try {
      if (!localStorage.getItem(key)) {
        const daysLeft = Math.round((nearest.nextDate - today) / 86400000);
        showToast(daysLeft === 0 ? "Bugün takvimimizde özel bir gün var. ♡" : `Takvimimizdeki özel güne ${daysLeft} gün kaldı. ♡`);
        localStorage.setItem(key, "shown");
      }
    } catch { /* Gizlilik ayarları localStorage kullanımını engellese de takvim çalışır. */ }
  }

  specialDaysList.innerHTML = days.map(day => {
    const daysLeft = Math.round((day.nextDate - today) / 86400000);
    const nextDate = `${day.nextDate.getFullYear()}-${String(day.nextDate.getMonth() + 1).padStart(2, "0")}-${String(day.nextDate.getDate()).padStart(2, "0")}`;
    rememberFavoriteItem("special_day", day);
    return `<article class="content-item" id="${escapeHtml(itemDomId("special_day", day.id))}" data-entry-type="special_day" data-entry-date="${escapeHtml(nextDate)}">
      <h3>✧ Takvimimizde saklı bir gün</h3>
      <details class="memory-reveal"><summary>Özel günün ayrıntılarını aç</summary><p><strong>${escapeHtml(day.title)}</strong></p><p>${escapeHtml(day.description || "Birlikte kutlayacağımız özel bir gün.")}</p></details>
      <span class="content-meta">${escapeHtml(formatDate(nextDate))} · ${day.is_annual ? "Her yıl" : "Tek seferlik"} · ${daysLeft === 0 ? "Bugün" : `${daysLeft} gün kaldı`}</span>
      <span class="content-meta content-author">${escapeHtml(getCreatorName(day.created_by))} ekledi</span>
      ${day.created_by === currentUser?.id ? `<div class="content-actions"><button type="button" data-delete-table="couple_special_days" data-delete-type="special_day" data-delete-id="${escapeHtml(day.id)}">Sil</button></div>` : ""}
    </article>`;
  }).join("");
  bindDeleteButtons(specialDaysList);
  applyCollectionFilters();
}

specialDayForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;
  const submitButton = specialDayForm.querySelector('button[type="submit"]');
  const message = document.getElementById("specialDayMessage");
  submitButton.disabled = true;
  message.textContent = "Takvime ekleniyor...";
  const { error } = await supabaseClient.from("couple_special_days").insert({
    created_by: currentUser.id,
    partner_id: currentProfile?.partner_id || null,
    title: document.getElementById("specialDayTitle").value.trim(),
    category: document.getElementById("specialDayCategory").value,
    event_date: document.getElementById("specialDayDate").value,
    is_annual: document.getElementById("specialDayAnnual").checked,
    description: document.getElementById("specialDayNote").value.trim() || null
  });
  submitButton.disabled = false;
  if (error) {
    message.textContent = "Takvime eklenemedi. Özellik SQL dosyası Supabase’te uygulanmış olmalı. " + getErrorMessage(error);
    return;
  }
  specialDayForm.reset();
  document.getElementById("specialDayAnnual").checked = true;
  document.getElementById("specialDayModal").close();
  showToast("Özel günümüz takvime eklendi. ♡");
  await loadSpecialDays();
});

/* =========================================
   FOTOĞRAF EKLE
========================================= */

photoForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const fileInput = document.getElementById("photoFile");
  const captionInput = document.getElementById("photoCaption");

  const file = fileInput.files[0];

  if (!file) {
    setFormMessage("photoMessage", "Önce bir fotoğraf seç.");
    return;
  }

  const extension = file.name.split(".").pop().toLowerCase();
  const videoExtensions = ["mp4", "webm", "mov", "m4v"];
  const imageExtensions = ["jpg", "jpeg", "png", "webp"];
  const isVideo = file.type.startsWith("video/") || videoExtensions.includes(extension);
  const allowedImageMime = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  const allowedImage = imageExtensions.includes(extension) && (allowedImageMime || !file.type || file.type === "application/octet-stream");
  const allowedVideoMime = ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"].includes(file.type);
  const allowedVideo = isVideo && (allowedVideoMime || (videoExtensions.includes(extension) && (!file.type || file.type === "application/octet-stream")));

  if (!(allowedImage || allowedVideo)) {
    setFormMessage(
      "photoMessage",
      "JPG, PNG, WEBP fotoğrafları veya MP4, WEBM, MOV, M4V videoları seçebilirsin."
    );
    return;
  }

  const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    setFormMessage(
      "photoMessage",
      isVideo ? "Video en fazla 50 MB olabilir." : "Fotoğraf en fazla 10 MB olabilir."
    );
    return;
  }

  const submitButton = photoForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;

  setFormMessage("photoMessage", isVideo ? "Video arşive yükleniyor..." : "Fotoğraf albüme yükleniyor...");

  const safeExtension = [...imageExtensions, ...videoExtensions].includes(extension) ? extension : "jpg";
  const contentType = file.type || ({
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
    mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/x-m4v"
  })[safeExtension];

  const filePath =
    `${currentUser.id}/media/${crypto.randomUUID()}.${safeExtension}`;

  const { error: uploadError } =
    await supabaseClient.storage
      .from("couple-media")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType
      });

  if (uploadError) {
    submitButton.disabled = false;

    setFormMessage(
      "photoMessage",
      "Fotoğraf yüklenemedi: " + getErrorMessage(uploadError)
    );
    return;
  }

  const { error: insertError } =
    await supabaseClient
      .from("couple_media")
      .insert({
        created_by: currentUser.id,
        partner_id: currentProfile?.partner_id || null,
        media_type: isVideo ? "video" : "image",
        album_id: isVideo ? null : (document.getElementById("photoAlbum")?.value || null),
        storage_path: filePath,
        caption: captionInput.value.trim(),
        media_date: document.getElementById("photoDate").value || getLocalDate()
      });

  if (insertError) {
    await supabaseClient.storage
      .from("couple-media")
      .remove([filePath]);

    submitButton.disabled = false;

    setFormMessage(
      "photoMessage",
      "Medya kaydı oluşturulamadı. Özellik SQL dosyasının uygulanması gerekebilir: " +
      getErrorMessage(insertError)
    );
    return;
  }

  submitButton.disabled = false;

  photoForm.reset();

  document.getElementById("photoModal").close();

  showToast("Anımız albüme eklendi. ❤️");

  await loadPhotos();
  updateFolderCounts();
});

albumForm?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;
  const button = albumForm.querySelector('button[type="submit"]'); button.disabled = true;
  const { error } = await supabaseClient.from("photo_albums").insert({ title: document.getElementById("albumTitle").value.trim(), description: document.getElementById("albumDescription").value.trim(), created_by: currentUser.id, partner_id: currentProfile?.partner_id || null });
  button.disabled = false;
  if (error) { document.getElementById("albumMessage").textContent = "Albüm oluşturulamadı: " + getErrorMessage(error); return; }
  albumForm.reset(); document.getElementById("albumModal").close(); showToast("Yeni albüm hazır. ♡"); await loadPhotos(); updateFolderCounts();
});

document.getElementById("newAlbumButton")?.addEventListener("click", () => document.getElementById("albumModal")?.showModal());
document.addEventListener("click", event => {
  const photo = event.target.closest("[data-photo-url]");
  if (photo) openPhotoLightbox(photo.dataset.photoUrl, photo.dataset.photoCaption || "♡");
});

/* =========================================
   MODAL PENCERELER
========================================= */

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    const modal = document.getElementById(button.dataset.open);

    if (modal) {
      if (modal.id === "accountSettingsModal") {
        populateAccountSettingsForm();
      }

      if (modal.id === "musicModal") {
        const shareCheckbox = document.getElementById("musicShared");
        shareCheckbox.checked = Boolean(currentProfile?.partner_id);
        shareCheckbox.disabled = !currentProfile?.partner_id;
      }

      modal.showModal();
    }
  });
});

function populateAccountSettingsForm() {
  accountSettingsForm.reset();
  settingsUsernameInput.value = currentProfile?.username || "";
  accountSettingsMessage.textContent = "";
}

accountSettingsForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    accountSettingsMessage.textContent =
      "Bu ayarları kullanmak için yeniden giriş yapmalısın.";
    return;
  }

  const username = settingsUsernameInput.value.trim();
  const currentUsername = currentProfile?.username || "";
  const shouldUpdateUsername = Boolean(username) && username !== currentUsername;
  const newPassword = settingsPasswordInput.value;
  const passwordConfirmation = settingsPasswordConfirmInput.value;
  const shouldUpdatePassword = Boolean(newPassword);
  const submitButton = accountSettingsForm.querySelector(
    'button[type="submit"]'
  );

  if (shouldUpdatePassword && newPassword.length < 8) {
    accountSettingsMessage.textContent =
      "Yeni şifren en az 8 karakter olmalı.";
    return;
  }

  if (shouldUpdatePassword && newPassword !== passwordConfirmation) {
    accountSettingsMessage.textContent =
      "Yeni şifreler birbiriyle eşleşmiyor.";
    return;
  }

  if (!shouldUpdateUsername && !shouldUpdatePassword) {
    accountSettingsMessage.textContent =
      "Değiştirmek istediğin kullanıcı adını veya yeni şifreni gir.";
    return;
  }

  submitButton.disabled = true;
  accountSettingsMessage.textContent = "Hesap ayarların kaydediliyor...";

  let usernameWasUpdated = false;

  try {
    if (shouldUpdateUsername) {
      // RLS remains the authority; the row filter limits this request to the signed-in user.
      const { data, error } = await supabaseClient
        .from("profiles")
        .update({ username })
        .eq("id", currentUser.id)
        .select("id, username")
        .maybeSingle();

      if (error) {
        accountSettingsMessage.textContent =
          "Kullanıcı adı güncellenemedi: " + getErrorMessage(error);
        return;
      }

      if (!data) {
        accountSettingsMessage.textContent =
          "Kullanıcı adı güncellenemedi. Supabase profiles tablosunda giriş yapan kişinin kendi satırını güncellemesine izin veren RLS politikası ve username-login işlevinin kullandığı username alanı gerekli.";
        return;
      }

      currentProfile = { ...(currentProfile || {}), username: data.username };
      usernameWasUpdated = true;
    }

    if (shouldUpdatePassword) {
      const { error } = await supabaseClient.auth.updateUser({
        password: newPassword
      });

      if (error) {
        accountSettingsMessage.textContent = usernameWasUpdated
          ? "Kullanıcı adın kaydedildi; şifre değiştirilemedi: " + getErrorMessage(error)
          : "Şifre değiştirilemedi: " + getErrorMessage(error);
        return;
      }
    }

    if (usernameWasUpdated) {
      await loadProfile();
    }

    document.getElementById("accountSettingsModal").close();
    accountSettingsForm.reset();
    showToast("Hesap ayarların güncellendi. ❤️");
  } catch (error) {
    accountSettingsMessage.textContent = usernameWasUpdated
      ? "Kullanıcı adın kaydedildi; diğer değişiklik tamamlanamadı: " + getErrorMessage(error)
      : "Hesap ayarları kaydedilemedi: " + getErrorMessage(error);
  } finally {
    settingsPasswordInput.value = "";
    settingsPasswordConfirmInput.value = "";
    submitButton.disabled = false;
  }
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    button.closest("dialog").close();
  });
});

document.querySelectorAll(".app-modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.close();
    }
  });
});

/* Klasörler açılana kadar içerikleri gizle; her klasörde geri dönüş düğmesi göster. */
const folderGrid = document.querySelector(".folder-grid");
const collectionSections = [...document.querySelectorAll(".collection-section")];
const collectionTools = document.querySelector(".collection-tools");


const collectionRoomDetails = {
  lettersSection: ["Mektup odası", "Kelimelerimizin saklandığı, kapağı açılmayı bekleyen küçük kitaplık", "✉"],
  memoriesSection: ["Anı bahçesi", "Birlikte yaşadığımız günlerin izinde küçük bir zaman yolculuğu", "✧"],
  photosSection: ["Fotoğraf albümlerimiz", "Fotoğraf kitabımızın sayfalarında birlikte bir yolculuk", "▧"],
  videosSection: ["Video arşivimiz", "Hareketli anılarımızı yeniden izlediğimiz küçük sinema", "▶"],
  musicSection: ["Bizim plak odamız", "Bize birbirimizi hatırlatan şarkılar, dönen plaklar ve ortak ezgiler", "♫"],
  notificationsSection: ["Küçük haberler", "Birbirimize bıraktığımız notlar ve bekleyen sürprizler", "♡"],
  favoritesSection: ["Kalbimizin köşesi", "En sevdiğimiz mektuplar, anılar ve fotoğraflar burada", "♥"],
  specialDaysSection: ["Yıldızlı takvim", "Birlikte beklediğimiz ve kutlayacağımız özel günler", "✧"]
};


const collectionThemeOptions = {
  lettersSection: [
    { id:"envelopes", name:"Mühürlü zarf arşivi", image:"img/lambali-bahce.png", layout:"envelope", previewPosition:"66.67% 0%" },
    { id:"open-letter", name:"Açık mektup masası", image:"img/romantic-garden.png", layout:"letter-desk", previewPosition:"100% 0%" },
    { id:"letter-wall", name:"Mektup zarf arşivi", image:"img/frosted-roses.png", layout:"letter-wall", previewPosition:"33.33% 100%" }
  ],
  memoriesSection: [
    { id:"timeline", name:"Zarf zaman çizgisi", image:"img/romantic-garden.png", layout:"timeline", previewPosition:"0% 0%" },
    { id:"diary-desk", name:"Günlük masası", image:"img/lambali-bahce.png", layout:"diary", previewPosition:"100% 100%" },
    { id:"winter-journal", name:"Kış günlüğü", image:"img/winter-cabin.png", layout:"winter", previewPosition:"33.33% 100%" }
  ],
  photosSection: [
    { id:"album-book", name:"Açık fotoğraf albümü", image:"img/romantic-garden.png", layout:"album", previewPosition:"0% 0%" },
    { id:"garden-string", name:"Bahçede ışık ipi", image:"img/lambali-bahce.png", layout:"string", previewPosition:"66.67% 0%" },
    { id:"framed-gallery", name:"Çerçeveli galeri", image:"img/frosted-roses.png", layout:"gallery", previewPosition:"100% 0%" }
  ],
  videosSection: [
    { id:"garden-cinema", name:"Bahçe sineması", image:"img/lambali-bahce.png", layout:"cinema", previewPosition:"33.33% 0%" },
    { id:"aurora-archive", name:"Kutup ışıkları", image:"img/aurora-mountains.png", layout:"aurora", previewPosition:"100% 0%" },
    { id:"frozen-reels", name:"Buzlu kareler", image:"img/frozen-lake.png", layout:"frozen", previewPosition:"33.33% 100%" }
  ],
  musicSection: [
    { id:"gramophone", name:"Pikap köşesi", image:"img/lambali-bahce.png", layout:"gramophone", previewPosition:"0% 100%" },
    { id:"moonlit-vinyl", name:"Ay ışığında plak", image:"img/romantic-garden.png", layout:"moonlit", previewPosition:"33.33% 0%" },
    { id:"winter-melody", name:"Kış melodisi", image:"img/winter-cabin.png", layout:"winter", previewPosition:"33.33% 100%" }
  ],
  notificationsSection: [
    { id:"lantern-notes", name:"Fenerli notlar", image:"img/lambali-bahce.png", layout:"lantern", previewPosition:"33.33% 100%" },
    { id:"aurora-mail", name:"Kutup ışıkları", image:"img/aurora-mountains.png", layout:"aurora", previewPosition:"100% 100%" },
    { id:"rose-post", name:"Gül bahçesi postası", image:"img/romantic-garden.png", layout:"rose", previewPosition:"66.67% 0%" }
  ],
  favoritesSection: [
    { id:"keepsake-box", name:"Hatıra kutusu", image:"img/frosted-roses.png", layout:"keepsake", previewPosition:"66.67% 100%" },
    { id:"rose-gallery", name:"Gül galerisi", image:"img/romantic-garden.png", layout:"rose", previewPosition:"0% 0%" },
    { id:"midnight-collection", name:"Gece koleksiyonu", image:"img/aurora-mountains.png", layout:"midnight", previewPosition:"100% 0%" }
  ],
  specialDaysSection: [
    { id:"moon-calendar", name:"Ay takvimi", image:"img/aurora-mountains.png", layout:"moon", previewPosition:"100% 100%" },
    { id:"rose-anniversary", name:"Gül günü", image:"img/romantic-garden.png", layout:"rose", previewPosition:"33.33% 100%" },
    { id:"winter-countdown", name:"Kış sayacı", image:"img/winter-cabin.png", layout:"winter", previewPosition:"0% 0%" }
  ]
};

function applyCollectionTheme(section, theme, save = false) {
  if (!section || !theme) return;
  section.dataset.collectionTheme = theme.layout;
  section.style.setProperty("--collection-wallpaper", 'url("' + theme.image + '")');
  const intro = section.querySelector(".collection-room-intro");
  if (intro) {
    intro.dataset.collectionTheme = theme.layout;
    intro.style.setProperty("--collection-wallpaper", 'url("' + theme.image + '")');
  }
  if (save) {
    try { localStorage.setItem("collection-theme:" + section.id, theme.id); } catch {}
  }
  const currentLabel = section.querySelector(".collection-theme-current");
  if (currentLabel) currentLabel.textContent = theme.name;
  section.querySelectorAll("[data-theme-choice]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme.id));
  });
}

function installCollectionThemeSelector(section, intro) {
  const options = collectionThemeOptions[section.id];
  if (!options) return;
  let savedId = "";
  try { savedId = localStorage.getItem("collection-theme:" + section.id) || ""; } catch {}
  if (section.id === "lettersSection" && savedId === "envelopes") savedId = "letter-wall";
  if (section.id === "photosSection" && savedId === "garden-string") savedId = "album-book";
  const selected = options.find(option => option.id === savedId) || (section.id === "lettersSection" ? options[2] : options[0]);
  const chooser = document.createElement("div");
  chooser.className = "collection-theme-selector";
  chooser.innerHTML = '<button type="button" class="collection-theme-trigger" aria-expanded="false" aria-label="Bu klasörün görünümünü seç"><span class="theme-trigger-symbol">✧</span><span class="theme-trigger-copy"><small>GÖRÜNÜMÜ SEÇ</small><strong class="collection-theme-current"></strong></span><span class="theme-trigger-arrow">⌄</span></button><div class="collection-theme-menu" hidden><div class="theme-menu-heading"><span class="eyebrow">BU KLASÖRE ÖZEL</span><button type="button" class="theme-menu-close" aria-label="Kapat">×</button></div><div class="collection-theme-options"></div></div>';
  const list = chooser.querySelector(".collection-theme-options");
  list.innerHTML = options.map(option => '<button type="button" class="collection-theme-option" data-theme-choice="' + escapeHtml(option.id) + '" aria-pressed="' + String(option.id === selected.id) + '"><span class="theme-option-preview" aria-hidden="true" style="--preview-position:' + escapeHtml(option.previewPosition) + '"></span><span><strong>' + escapeHtml(option.name) + '</strong><small>Önizle ve uygula</small></span><i aria-hidden="true">♡</i></button>').join("");
  const menu = chooser.querySelector(".collection-theme-menu");
  chooser.dataset.sectionId = section.id;
  menu.id = "collection-theme-menu-" + section.id;
  menu.dataset.sectionId = section.id;
  document.body.append(menu);
  intro.append(chooser);
  applyCollectionTheme(section, selected);
}

document.addEventListener("click", event => {
  const trigger = event.target.closest(".collection-theme-trigger");
  const choice = event.target.closest("[data-theme-choice]");
  const close = event.target.closest(".theme-menu-close");
  const setMenuOpen = (menu, open) => {
    menu.hidden = !open;
    const owner = document.querySelector('.collection-theme-selector[data-section-id="' + menu.dataset.sectionId + '"]');
    owner?.querySelector(".collection-theme-trigger")?.setAttribute("aria-expanded", String(open));
  };
  if (trigger) {
    const chooser = trigger.closest(".collection-theme-selector");
    const menu = document.getElementById("collection-theme-menu-" + chooser.dataset.sectionId);
    const opening = menu.hidden;
    document.querySelectorAll(".collection-theme-menu:not([hidden])").forEach(other => setMenuOpen(other, false));
    if (opening) {
      setMenuOpen(menu, true);
      const rect = trigger.getBoundingClientRect();
      const menuHeight = menu.getBoundingClientRect().height;
      menu.style.top = Math.max(12, Math.min(rect.bottom + 10, window.innerHeight - menuHeight - 12)) + "px";
      menu.style.right = Math.max(12, window.innerWidth - rect.right) + "px";
    }
    return;
  }
  if (choice) {
    const menu = choice.closest(".collection-theme-menu");
    const section = menu ? document.getElementById(menu.dataset.sectionId) : null;
    const option = (collectionThemeOptions[section?.id] || []).find(item => item.id === choice.dataset.themeChoice);
    if (section && option) {
      applyCollectionTheme(section, option, true);
      setMenuOpen(menu, false);
      showToast(option.name + " görünümü uygulandı. ♡");
    }
    return;
  }
  if (close) {
    const menu = close.closest(".collection-theme-menu");
    if (menu) setMenuOpen(menu, false);
    return;
  }
  if (!event.target.closest(".collection-theme-selector") && !event.target.closest(".collection-theme-menu")) {
    document.querySelectorAll(".collection-theme-menu:not([hidden])").forEach(menu => setMenuOpen(menu, false));
  }
});

function ensureCollectionRoom(section) {
  if (!section) return;
  let intro = section.querySelector(".collection-room-intro");
  const [title, subtitle, symbol] = collectionRoomDetails[section.id] || ["Bizim odamız", "Yalnızca ikimize ait", "♡"];
  if (!intro) {
    intro = document.createElement("div");
    intro.className = "collection-room-intro";
    intro.dataset.room = section.id;
    const heading = section.querySelector(".section-heading");
    if (heading) heading.before(intro);
    else section.prepend(intro);
  }
  // Existing banner is refreshed too, so older cached markup cannot preserve broken remote images.
  intro.dataset.room = section.id;
  intro.innerHTML = `<span class="room-symbol" aria-hidden="true">${symbol}</span><div class="room-intro-copy"><span class="eyebrow">KÜÇÜK DÜNYAMIZ · ÖZEL BİR KÖŞE</span><h2>${title}</h2><p>${subtitle}</p></div><span class="room-sparkle" aria-hidden="true">✧</span>`;
  installCollectionThemeSelector(section, intro);
}

function openPhotoLightbox(source, caption, isVideo = false) {
  let dialog = document.getElementById("photoLightbox");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "photoLightbox";
    dialog.className = "photo-lightbox";
    dialog.innerHTML = `<button type="button" class="photo-lightbox-close" aria-label="Kapat">×</button><div class="photo-lightbox-content"></div><p class="photo-lightbox-caption"></p>`;
    document.body.append(dialog);
    dialog.querySelector(".photo-lightbox-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  }
  const content = dialog.querySelector(".photo-lightbox-content");
  content.innerHTML = isVideo
    ? `<video src="${escapeHtml(source)}" controls autoplay playsinline></video>`
    : `<img src="${escapeHtml(source)}" alt="${escapeHtml(caption || "Birlikte sakladığımız an")}" />`;
  dialog.querySelector(".photo-lightbox-caption").textContent = caption || "♡";
  dialog.showModal();
}

function openCollection(sectionId, scrollTarget = null) {
  const section = document.getElementById(sectionId);
  if (!section || !section.classList.contains("collection-section")) return;
  folderGrid?.classList.add("is-hidden");
  collectionSections.forEach(item => item.classList.toggle("is-hidden", item !== section));
  ensureCollectionRoom(section);
  collectionTools?.classList.remove("is-hidden");
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  if (scrollTarget) setTimeout(() => scrollTarget.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
}

function showFolders() {
  collectionSections.forEach(section => section.classList.add("is-hidden"));
  collectionTools?.classList.add("is-hidden");
  folderGrid?.classList.remove("is-hidden");
  folderGrid?.scrollIntoView({ behavior: "smooth", block: "start" });
}

collectionSections.forEach(section => {
  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "back-to-folders";
  backButton.textContent = "← Ana sayfaya dön";
  backButton.addEventListener("click", showFolders);
  section.prepend(backButton);
});

/* folder-card-immersive-click: allow opening a room by clicking anywhere on its cover/card */
document.querySelectorAll(".folder-grid .feature-card").forEach(card => {
  card.setAttribute("role", "link");
  card.setAttribute("tabindex", "0");
  const trigger = card.querySelector("[data-scroll]");
  const enter = () => { if (trigger) openCollection(trigger.dataset.scroll); };
  card.addEventListener("click", event => {
    if (event.target.closest("button")) return;
    enter();
  });
  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      enter();
    }
  });
});

document.querySelectorAll("[data-scroll]").forEach(button => {
  button.addEventListener("click", () => openCollection(button.dataset.scroll));
});

globalSearch.addEventListener("input", applyCollectionFilters);
typeFilter.addEventListener("change", applyCollectionFilters);
dateFilter.addEventListener("change", applyCollectionFilters);
backgroundMusicSelect.addEventListener("change", saveSharedBackgroundMusicSelection);

photosList.addEventListener("click", event => {
  const image = event.target.closest(".photo-reveal img");
  const video = event.target.closest(".photo-reveal video");
  if (image) {
    event.preventDefault();
    openPhotoLightbox(image.currentSrc || image.src, image.alt || image.closest(".photo-reveal")?.querySelector("p")?.textContent || "♡");
  } else if (video) {
    event.preventDefault();
    openPhotoLightbox(video.currentSrc || video.src, video.getAttribute("aria-label") || "♡", true);
  }
});

musicList.addEventListener("play", event => {
  if (event.target.matches("audio")) event.target.closest(".music-item")?.classList.add("is-playing");
}, true);
musicList.addEventListener("pause", event => {
  if (event.target.matches("audio")) event.target.closest(".music-item")?.classList.remove("is-playing");
}, true);
musicList.addEventListener("ended", event => {
  if (event.target.matches("audio")) event.target.closest(".music-item")?.classList.remove("is-playing");
}, true);

/* =========================================
   ÇIKIŞ
========================================= */

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = "Çıkış yapılıyor...";

  const { error } = await supabaseClient.auth.signOut();

  logoutButton.disabled = false;
  logoutButton.textContent = "Çıkış";

  if (error) {
    showToast("Çıkış yapılamadı: " + getErrorMessage(error));
    return;
  }

  if (backgroundMusicChannel) {
    await supabaseClient.removeChannel(backgroundMusicChannel);
    backgroundMusicChannel = null;
  }
  backgroundMusicPlayer.pause();

  currentUser = null;
  currentProfile = null;

  showLogin();
});

/* =========================================
   OTURUM DEĞİŞİKLİKLERİ
========================================= */

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    showLogin();

    resetSection.hidden = false;
    loginForm.style.display = "none";

    authMessage.textContent =
      "Yeni şifreni belirleyebilirsin. ❤️";
  }

  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentProfile = null;
    showLogin();
  }
});

/* =========================================
   SAYFA AÇILIRKEN OTURUMU KONTROL ET
========================================= */

async function initializeApp() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Oturum kontrolü başarısız:", error.message);
    return;
  }

  if (data.session?.user) {
    currentUser = data.session.user;
    await openUserWorld();
  }
}

initializeApp();


/* Hash routes give every collection an independent address on static hosting. */
function dashboardRouteForSection(section) {
  return section.id
    .replace(/Section$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}
const dashboardSectionByRoute = new Map(
  collectionSections.map(section => [dashboardRouteForSection(section), section])
);

function renderDashboardRoute(route, scrollTarget = null) {
  const section = dashboardSectionByRoute.get(route);
  const isHome = !section;
  dashboard.dataset.view = isHome ? "home" : route;
  folderGrid?.classList.toggle("is-hidden", !isHome);
  collectionSections.forEach(item => item.classList.toggle("is-hidden", item !== section));
  collectionTools?.classList.toggle("is-hidden", isHome);
  if (section) ensureCollectionRoom(section);
  const pageHeading = section?.querySelector(".section-heading h2")?.textContent?.trim();
  document.title = pageHeading ? `${pageHeading} · Küçük Dünyamız` : "Küçük Dünyamız ❤️";
  requestAnimationFrame(() => {
    if (scrollTarget instanceof Element) {
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
}

function navigateDashboardRoute(route, { push = true, scrollTarget = null } = {}) {
  const requested = String(route || "home").split("/").filter(Boolean).pop()?.toLowerCase() || "home";
  const normalized = dashboardSectionByRoute.has(requested) ? requested : "home";
  const nextHash = `#/${normalized}`;
  if (window.location.hash !== nextHash) {
    const method = push ? "pushState" : "replaceState";
    window.history[method]({ dashboardRoute: normalized }, "", nextHash);
  }
  renderDashboardRoute(normalized, scrollTarget);
}

function restoreDashboardRouteFromHash() {
  if (!currentUser || dashboard.hidden) return;
  const requested = window.location.hash.slice(1).split("?")[0].split("/").filter(Boolean).pop() || "home";
  navigateDashboardRoute(requested, { push: false });
}

function openCollection(sectionId, scrollTarget = null) {
  const section = document.getElementById(sectionId);
  if (!section || !section.classList.contains("collection-section")) return;
  navigateDashboardRoute(dashboardRouteForSection(section), { push: true, scrollTarget });
}

function showFolders() {
  navigateDashboardRoute("home", { push: true });
}

window.addEventListener("hashchange", restoreDashboardRouteFromHash);
window.addEventListener("popstate", restoreDashboardRouteFromHash);
