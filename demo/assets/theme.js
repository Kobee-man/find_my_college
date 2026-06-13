/* ============================================================
   研径 · 共享脚本
   1) Tailwind 主题配置(须在 tailwind CDN 之后、DOM 之前引入)
   2) 入场动画(IntersectionObserver)
   3) 共享导航 / 页脚注入(可选:给 data-shared="nav|footer" 的占位元素)
   ============================================================ */

/* 1) Tailwind 配置 —— 与 theme.css 的变量保持同步 */
if (window.tailwind) {
  window.tailwind.config = {
    theme: {
      extend: {
        fontFamily: {
          sans: ['"Noto Sans SC"', "system-ui", "sans-serif"],
          serif: ['"Noto Serif SC"', "serif"],
        },
        colors: {
          ink: "#1B1A17",
          paper: "#FBFAF7",
          accent: { DEFAULT: "#2B4C8C", soft: "#EAF0F9", deep: "#1E3666" },
        },
        borderRadius: { "2.5xl": "1.4rem" },
      },
    },
  };
}

/* 站点导航项(单一数据源,改一处全站生效) */
window.SITE_NAV = [
  { href: "index.html#schools", label: "院校库" },
  { href: "compare.html", label: "专业对比" },
  { href: "index.html#chat", label: "AI 问答" },
  { href: "recommend.html", label: "智能推荐" },
];

/* 2) + 3) DOM 就绪后执行 */
document.addEventListener("DOMContentLoaded", function () {
  injectChrome();
  initReveal();
});

/* 共享导航 / 页脚注入 */
function injectChrome() {
  var navLinks = window.SITE_NAV.map(function (n) {
    return '<a href="' + n.href + '" class="hover:text-accent transition">' + n.label + "</a>";
  }).join("");

  var navHost = document.querySelector('[data-shared="nav"]');
  if (navHost) {
    var mobileLinks = window.SITE_NAV.map(function (n, i) {
      return '<a href="' + n.href + '" data-mi="' + i + '" class="mob-item block text-3xl font-serif font-bold py-3 text-ink/85">' + n.label + "</a>";
    }).join("");

    navHost.innerHTML =
      '<header class="fixed top-0 inset-x-0 z-50 flex justify-center px-4 pt-5">' +
      '<nav class="w-full max-w-6xl flex items-center justify-between gap-6 rounded-full bg-white/70 backdrop-blur-xl hairline px-5 py-2.5 shadow-[0_8px_30px_-12px_rgba(27,26,23,0.18)]">' +
        '<a href="index.html" class="flex items-center gap-2.5">' +
          '<span class="grid place-items-center w-9 h-9 rounded-xl bg-accent text-white font-serif font-black text-lg">研</span>' +
          '<span class="font-serif font-bold text-lg tracking-tight">研径</span>' +
          '<span class="hidden sm:inline text-[11px] text-ink/40 border-l border-ink/10 pl-2.5">考研择校知识库</span>' +
        "</a>" +
        '<div class="hidden md:flex items-center gap-7 text-sm text-ink/70">' + navLinks + "</div>" +
        '<div class="flex items-center gap-2">' +
          '<a href="login.html" class="hidden md:inline text-sm text-ink/60 hover:text-accent transition px-2">登录</a>' +
          '<a href="index.html#chat" class="hidden md:flex group items-center gap-2 rounded-full bg-ink text-white pl-4 pr-1.5 py-1.5 text-sm active:scale-[0.98] transition">开始择校' +
            '<span class="grid place-items-center w-7 h-7 rounded-full bg-white/15 group-hover:translate-x-0.5 transition">→</span></a>' +
          // 汉堡按钮(仅移动端)
          '<button id="mobBtn" aria-label="菜单" class="md:hidden grid place-items-center w-10 h-10 rounded-full hairline bg-white/60">' +
            '<span class="relative block w-5 h-3"><span id="mb1" class="absolute inset-x-0 top-0 h-0.5 bg-ink rounded transition-transform duration-300"></span>' +
            '<span id="mb2" class="absolute inset-x-0 bottom-0 h-0.5 bg-ink rounded transition-transform duration-300"></span></span></button>' +
        "</div>" +
      "</nav></header>" +
      // 全屏玻璃菜单
      '<div id="mobMenu" class="fixed inset-0 z-40 hidden flex-col bg-white/85 backdrop-blur-2xl px-8 pt-28">' +
        mobileLinks +
        '<a href="login.html" data-mi="9" class="mob-item block text-3xl font-serif font-bold py-3 text-ink/85">登录 / 注册</a>' +
        '<a href="index.html#chat" class="mob-item mt-6 inline-flex w-max items-center gap-2 rounded-full bg-ink text-white pl-5 pr-2 py-2.5">开始择校 <span class="grid place-items-center w-7 h-7 rounded-full bg-white/15">→</span></a>' +
      "</div>";

    initMobileMenu();
  }

  var footHost = document.querySelector('[data-shared="footer"]');
  if (footHost) {
    footHost.innerHTML =
      '<footer class="border-t border-ink/8 bg-paper">' +
      '<div class="mx-auto max-w-6xl px-5 py-12 grid md:grid-cols-4 gap-8 text-sm">' +
        '<div class="md:col-span-2">' +
          '<div class="flex items-center gap-2.5"><span class="grid place-items-center w-8 h-8 rounded-lg bg-accent text-white font-serif font-black">研</span><span class="font-serif font-bold text-lg">研径</span></div>' +
          '<p class="mt-3 text-ink/45 leading-relaxed max-w-sm">考研择校知识库。用真实数据和会查证的 AI,帮你把择校决定做对。</p>' +
        "</div>" +
        '<div><div class="font-medium text-ink/70">功能</div><ul class="mt-3 space-y-2 text-ink/45">' + navLinks.replace(/hover:text-accent transition/g, "hover:text-accent transition block") + "</ul></div>" +
        '<div><div class="font-medium text-ink/70">数据说明</div><ul class="mt-3 space-y-2 text-ink/45"><li>数据来源:研招网、各校研究生院</li><li>仅供参考,请以官方公布为准</li><li>本页为演示 Demo,数据为示例</li></ul></div>' +
      "</div>" +
      '<div class="border-t border-ink/8 py-5 text-center text-xs text-ink/35">© 2026 研径 · 考研择校知识库 Demo</div></footer>';
  }
}

/* 移动端菜单:汉堡 morph 成 X + 全屏玻璃菜单 + 错落淡入 */
function initMobileMenu() {
  var btn = document.getElementById("mobBtn");
  var menu = document.getElementById("mobMenu");
  var b1 = document.getElementById("mb1");
  var b2 = document.getElementById("mb2");
  if (!btn || !menu) return;
  var open = false;

  function setItems(show) {
    var items = menu.querySelectorAll(".mob-item");
    items.forEach(function (el, i) {
      el.style.transition = "opacity .4s ease, transform .4s ease";
      el.style.transitionDelay = (show ? 0.08 + i * 0.06 : 0) + "s";
      el.style.opacity = show ? "1" : "0";
      el.style.transform = show ? "none" : "translateY(16px)";
    });
  }

  function toggle() {
    open = !open;
    if (open) {
      menu.classList.remove("hidden");
      menu.classList.add("flex");
      document.body.style.overflow = "hidden";
      // 汉堡 → X
      b1.style.transform = "translateY(5px) rotate(45deg)";
      b2.style.transform = "translateY(-5px) rotate(-45deg)";
      requestAnimationFrame(function () { setItems(true); });
    } else {
      setItems(false);
      document.body.style.overflow = "";
      b1.style.transform = "";
      b2.style.transform = "";
      setTimeout(function () { menu.classList.add("hidden"); menu.classList.remove("flex"); }, 300);
    }
  }

  btn.addEventListener("click", toggle);
  // 点链接后关闭
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { if (open) toggle(); });
  });
}

/* 入场动画 */
function initReveal() {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var els = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    els.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  els.forEach(function (el) { io.observe(el); });
}

/* 复用:生成圆形校徽 SVG。color=品牌色,char=简称, size=直径 */
window.crest = function (color, char, size) {
  size = size || 56;
  var fs = Math.round(size * 0.34);
  var y = Math.round(size / 2 + fs * 0.35);
  return (
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 56 56" class="rounded-full shrink-0">' +
    '<circle cx="28" cy="28" r="28" fill="' + color + '"/>' +
    '<text x="28" y="' + (28 + fs * 0.35).toFixed(0) + '" text-anchor="middle" fill="#fff" font-family="Noto Serif SC,serif" font-weight="900" font-size="' + fs + '">' + char + "</text></svg>"
  );
};
