(() => {
  // === GANTI HANYA BARIS INI DENGAN PROJECT ID FIREBASE-MU ===
  const FIREBASE_PROJECT_ID = "voclab-stats";

  const LIKE_KEY = "voclab_support_liked_v1";
  const USER_COUNTED_KEY = "voclab_cloud_user_counted_v1";
  const CACHE_KEY = "voclab_stats_cache_v1";

  const isConfigured =
    Boolean(FIREBASE_PROJECT_ID) &&
    !FIREBASE_PROJECT_ID.startsWith("GANTI_DENGAN_");

  const DOC_PATH = `projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/stats/global`;
  const DOC_URL = `https://firestore.googleapis.com/v1/${DOC_PATH}`;
  const COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`;

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return { totalLikes: 0, totalUsers: 0 };
      const parsed = JSON.parse(raw);
      return {
        totalLikes: Number(parsed.totalLikes) || 0,
        totalUsers: Number(parsed.totalUsers) || 0,
      };
    } catch {
      return { totalLikes: 0, totalUsers: 0 };
    }
  }

  function writeCache(stats) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
    } catch {}
  }

  function isLikedLocal() {
    try {
      return localStorage.getItem(LIKE_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setLikedLocal(val) {
    try {
      localStorage.setItem(LIKE_KEY, val ? "1" : "0");
    } catch {}
  }

  function readNumField(field) {
    if (!field) return 0;
    const raw = field.integerValue ?? field.doubleValue ?? 0;
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.trunc(num) : 0;
  }

  let currentStats = readCache();
  let busyLike = false;

  async function fetchStats() {
    if (!isConfigured) {
      return { ...currentStats, cloud: false };
    }
    const res = await fetch(DOC_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const fields = data.fields || {};
    currentStats = {
      totalLikes: readNumField(fields.totalLikes),
      totalUsers: readNumField(fields.totalUsers),
    };
    writeCache(currentStats);
    updateFootprintBadge();
    return { ...currentStats, cloud: true };
  }

  async function incrementField(fieldName, delta) {
    const res = await fetch(COMMIT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        writes: [
          {
            transform: {
              document: DOC_PATH,
              fieldTransforms: [
                {
                  fieldPath: fieldName,
                  increment: { integerValue: String(delta) },
                },
              ],
            },
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const resultVal = data?.writeResults?.[0]?.transformResults?.[0];
    if (resultVal) {
      return readNumField(resultVal);
    }
    const latest = await fetchStats();
    return fieldName === "totalLikes" ? latest.totalLikes : latest.totalUsers;
  }

  async function registerVisitorOnce() {
    if (!isConfigured) return;
    let alreadyCounted = false;
    try {
      alreadyCounted = localStorage.getItem(USER_COUNTED_KEY) === "1";
    } catch {}

    if (alreadyCounted) {
      try {
        await fetchStats();
      } catch {}
      return;
    }

    try {
      const nextUsers = await incrementField("totalUsers", 1);
      currentStats.totalUsers = nextUsers;
      writeCache(currentStats);
      try {
        localStorage.setItem(USER_COUNTED_KEY, "1");
      } catch {}
      updateFootprintBadge();
    } catch (err) {
      console.warn("Gagal mencatat pengunjung baru:", err);
      try {
        await fetchStats();
      } catch {}
    }
  }

  async function toggleLike() {
    if (busyLike) {
      return {
        liked: isLikedLocal(),
        totalLikes: currentStats.totalLikes,
        cloud: isConfigured,
        busy: true,
      };
    }

    const prevLiked = isLikedLocal();
    const nextLiked = !prevLiked;

    if (!isConfigured) {
      setLikedLocal(nextLiked);
      return {
        liked: nextLiked,
        totalLikes: nextLiked ? 1 : 0,
        cloud: false,
      };
    }

    busyLike = true;
    try {
      const delta = nextLiked ? 1 : -1;
      // Cegah angka turun di bawah 0
      if (delta === -1 && currentStats.totalLikes <= 0) {
        setLikedLocal(false);
        return { liked: false, totalLikes: 0, cloud: true };
      }

      const newCount = await incrementField("totalLikes", delta);
      setLikedLocal(nextLiked);
      currentStats.totalLikes = newCount;
      writeCache(currentStats);
      return { liked: nextLiked, totalLikes: newCount, cloud: true };
    } catch (err) {
      console.warn("Gagal memperbarui dukungan:", err);
      return {
        liked: prevLiked,
        totalLikes: currentStats.totalLikes,
        cloud: false,
        error: true,
      };
    } finally {
      busyLike = false;
    }
  }

  function updateFootprintBadge() {
    if (!isConfigured && currentStats.totalUsers === 0) return;
    const count = Math.max(currentStats.totalUsers, 1);
    const targetText = `🌱 Jejak pengguna: ${count} pengguna`;

    document.querySelectorAll("span, div, small, p").forEach((el) => {
      if (el.children.length > 0) return;
      const txt = (el.textContent || "").trim();
      if (/jejak pengguna\s*:/i.test(txt) && txt !== targetText) {
        el.textContent = targetText;
      }
    });
  }

  window.VOCLAB_STATS = {
    isConfigured: () => isConfigured,
    getLiked: isLikedLocal,
    getCached: () => ({ ...currentStats }),
    fetchStats,
    toggleLike,
    updateFootprintBadge,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", registerVisitorOnce);
  } else {
    registerVisitorOnce();
  }
})();