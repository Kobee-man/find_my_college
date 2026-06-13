"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, type UserInfo } from "@/lib/auth";

/**
 * 个人中心头部(客户端):读 /me 显示真实用户。
 * 未登录或 token 失效 → 跳登录页。
 * 退出登录 → 清 token 跳登录页。
 */
export default function ProfileHeader() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const router = useRouter();

  useEffect(() => {
    auth
      .me()
      .then(setUser)
      .catch(() => router.replace("/login"));
  }, [router]);

  function logout() {
    auth.logout();
    router.replace("/login");
  }

  // 加载中占位
  const name = user?.nickname ?? "…";
  const initial = user?.nickname?.[0] ?? "研";

  return (
    <div className="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row sm:items-center gap-5">
      <div className="crest-ring rounded-full">
        <div className="grid place-items-center w-20 h-20 rounded-full bg-accent text-white font-serif font-black text-3xl">
          {initial}
        </div>
      </div>
      <div className="flex-1">
        <h1 className="font-serif font-black text-3xl tracking-tight">{name}</h1>
        <p className="mt-1 text-sm text-ink/50">
          {user ? `@${user.username} · 考研年份 2027` : "加载中…"}
        </p>
      </div>
      <button
        onClick={logout}
        className="rounded-full hairline bg-white text-sm px-5 py-2.5 hover:border-accent/40 hover:text-accent transition self-start"
      >
        退出登录
      </button>
    </div>
  );
}
