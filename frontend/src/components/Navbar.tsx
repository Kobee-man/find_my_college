"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getToken, clearToken, AUTH_EVENT } from "@/lib/auth";

const NAV = [
  { href: "/search", label: "院校库" },
  { href: "/major-search", label: "按专业搜" },
  { href: "/compare", label: "专业对比" },
  { href: "/#chat", label: "AI 问答" },
  { href: "/recommend", label: "智能推荐" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const router = useRouter();

  // 打开移动菜单时锁定 body 滚动
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // 读登录态 + 订阅变化(登录/退出/跨标签页都即时反映)
  useEffect(() => {
    const sync = () => setLoggedIn(!!getToken());
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function logout() {
    clearToken();
    setOpen(false);
    router.push("/");
  }

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 flex justify-center px-4 pt-5">
        <nav className="w-full max-w-6xl flex items-center justify-between gap-6 rounded-full bg-white/70 backdrop-blur-xl hairline px-5 py-2.5 shadow-[0_8px_30px_-12px_rgba(27,26,23,0.18)]">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-accent text-white font-serif font-black text-lg">
              研
            </span>
            <span className="font-serif font-bold text-lg tracking-tight">研径</span>
            <span className="hidden sm:inline text-[11px] text-ink/40 border-l border-ink/10 pl-2.5">
              考研择校知识库
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm text-ink/70">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-accent transition">
                {n.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {loggedIn ? (
              <>
                <Link
                  href="/profile"
                  className="hidden md:inline text-sm text-ink/60 hover:text-accent transition px-2"
                >
                  个人中心
                </Link>
                <button
                  onClick={logout}
                  className="hidden md:inline text-sm text-ink/40 hover:text-accent transition px-2"
                >
                  退出
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="hidden md:inline text-sm text-ink/60 hover:text-accent transition px-2"
              >
                登录
              </Link>
            )}
            <Link
              href="/#chat"
              className="hidden md:flex group items-center gap-2 rounded-full bg-ink text-white pl-4 pr-1.5 py-1.5 text-sm active:scale-[0.98] transition"
            >
              开始择校
              <span className="grid place-items-center w-7 h-7 rounded-full bg-white/15 group-hover:translate-x-0.5 transition">
                →
              </span>
            </Link>
            {/* 汉堡 */}
            <button
              aria-label="菜单"
              onClick={() => setOpen((v) => !v)}
              className="md:hidden grid place-items-center w-10 h-10 rounded-full hairline bg-white/60"
            >
              <span className="relative block w-5 h-3">
                <span
                  className="absolute inset-x-0 top-0 h-0.5 bg-ink rounded transition-transform duration-300"
                  style={{ transform: open ? "translateY(5px) rotate(45deg)" : "" }}
                />
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-ink rounded transition-transform duration-300"
                  style={{ transform: open ? "translateY(-5px) rotate(-45deg)" : "" }}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* 全屏玻璃菜单 */}
      <div
        className={`fixed inset-0 z-40 flex-col bg-white/85 backdrop-blur-2xl px-8 pt-28 transition-opacity duration-300 ${
          open ? "flex opacity-100" : "hidden opacity-0"
        }`}
      >
        {[...NAV, loggedIn ? { href: "/profile", label: "个人中心" } : { href: "/login", label: "登录 / 注册" }].map((n, i) => (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            className="block text-3xl font-serif font-bold py-3 text-ink/85"
            style={{
              transition: "opacity .4s ease, transform .4s ease",
              transitionDelay: open ? `${0.08 + i * 0.06}s` : "0s",
              opacity: open ? 1 : 0,
              transform: open ? "none" : "translateY(16px)",
            }}
          >
            {n.label}
          </Link>
        ))}
        {loggedIn && (
          <button
            onClick={logout}
            className="block text-left text-3xl font-serif font-bold py-3 text-ink/40"
            style={{
              transition: "opacity .4s ease, transform .4s ease",
              transitionDelay: open ? `${0.08 + (NAV.length + 1) * 0.06}s` : "0s",
              opacity: open ? 1 : 0,
              transform: open ? "none" : "translateY(16px)",
            }}
          >
            退出登录
          </button>
        )}
      </div>
    </>
  );
}
