/** Runs before hydration — keep in sync with src/lib/app-mode-inline.ts */
(function () {
  try {
    document.documentElement.classList.add("light");
    document.documentElement.classList.remove("dark");
    localStorage.setItem("yike-theme", "light");
  } catch (e) {}
})();

(function () {
  try {
    var nav = window.navigator || {};
    var ref = document.referrer || "";
    var app = ref.indexOf("android-app://") === 0;
    if (!app && window.matchMedia) {
      app =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.matchMedia("(display-mode: minimal-ui)").matches;
    }
    if (!app && nav.standalone === true) app = true;
    document.documentElement.classList.add(app ? "yike-app-mode" : "yike-web-mode");
    document.documentElement.classList.add(
      app ? "yike-boot-splash-enabled" : "yike-boot-splash-disabled",
    );
  } catch (e) {
    document.documentElement.classList.add("yike-web-mode", "yike-boot-splash-disabled");
  }
})();

(function () {
  try {
    if (document.referrer.indexOf("android-app://") !== 0) return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (r) {
        r.unregister();
      });
    });
  } catch (e) {}
})();

(function () {
  var done = false;
  var MAX = 2600;
  var SRC = "/splash/splash-1080x1920.webp";
  function htmlDone() {
    document.documentElement.classList.remove("yike-boot-splash-enabled");
    document.documentElement.classList.add("yike-boot-splash-disabled");
  }
  function hide() {
    if (done) return;
    done = true;
    var s = document.getElementById("yike-boot-splash");
    if (s) s.classList.add("yike-boot-splash--out");
    htmlDone();
  }
  function showRecovery() {
    if (done) return;
    var s = document.getElementById("yike-boot-splash");
    if (s) s.classList.add("yike-boot-splash--recovery");
  }
  function bind() {
    var c = document.getElementById("yike-boot-continue");
    var r = document.getElementById("yike-boot-refresh");
    if (c) c.addEventListener("click", hide, { once: true });
    if (r)
      r.addEventListener(
        "click",
        function () {
          window.location.reload();
        },
        { once: true },
      );
  }
  function armImage() {
    var img = document.getElementById("yike-boot-splash-img");
    if (img) img.setAttribute("src", SRC);
  }
  function boot() {
    if (!document.documentElement.classList.contains("yike-boot-splash-enabled")) {
      htmlDone();
      return;
    }
    armImage();
    bind();
    setTimeout(showRecovery, 2300);
    setTimeout(hide, 2000);
    setTimeout(hide, MAX);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
  window.addEventListener(
    "pageshow",
    function () {
      if (!document.documentElement.classList.contains("yike-boot-splash-enabled")) {
        htmlDone();
        return;
      }
      setTimeout(hide, MAX);
    },
    { once: true },
  );
})();