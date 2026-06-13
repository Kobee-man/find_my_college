"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/auth";

export default function LoginPage() {
  const [isReg, setIsReg] = useState(false);
  const [account, setAccount] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isReg) {
        // 注册:account 当作用户名,注册成功后自动登录
        await auth.register({ username: account, password, nickname });
        await auth.login(account, password, true);
      } else {
        await auth.login(account, password, remember);
      }
      router.push("/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败,请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <section className="mesh-bg min-h-[100dvh] flex items-center justify-center px-5 py-28">
        <div className="reveal in w-full max-w-md">
          <div className="rounded-2_5xl bg-white hairline card-soft p-8">
            <div className="flex items-center gap-2.5 justify-center">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-accent text-white font-serif font-black text-xl">研</span>
              <span className="font-serif font-bold text-xl">研径</span>
            </div>

            {/* tab */}
            <div className="mt-7 grid grid-cols-2 gap-1 rounded-xl bg-paper hairline p-1 text-sm">
              <button type="button" onClick={() => { setIsReg(false); setError(null); }} className={`rounded-lg py-2 transition ${isReg ? "text-ink/60" : "bg-accent text-white"}`}>登录</button>
              <button type="button" onClick={() => { setIsReg(true); setError(null); }} className={`rounded-lg py-2 transition ${isReg ? "bg-accent text-white" : "text-ink/60"}`}>注册</button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="tag text-ink/50 block mb-1.5">{isReg ? "用户名" : "用户名 / 邮箱"}</label>
                <input value={account} onChange={(e) => setAccount(e.target.value)} type="text" required className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder={isReg ? "起一个用户名" : "用户名或邮箱"} />
              </div>
              {isReg && (
                <div>
                  <label className="tag text-ink/50 block mb-1.5">昵称</label>
                  <input value={nickname} onChange={(e) => setNickname(e.target.value)} type="text" className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder="给自己起个名字(可选)" />
                </div>
              )}
              <div>
                <label className="tag text-ink/50 block mb-1.5">密码</label>
                <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required minLength={8} className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder="至少 8 位" />
              </div>
              {!isReg && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-ink/55 cursor-pointer"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-accent" /> 记住我</label>
                  <a href="#" className="text-accent hover:underline">忘记密码?</a>
                </div>
              )}
              {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-ink text-white py-3 text-sm hover:bg-black transition active:scale-[0.99] disabled:opacity-50">
                {loading ? "处理中…" : isReg ? "创建账号" : "登录"}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-3 text-xs text-ink/35">
              <span className="flex-1 border-t border-ink/8" />或<span className="flex-1 border-t border-ink/8" />
            </div>
            <button type="button" className="mt-5 w-full rounded-xl hairline bg-white py-3 text-sm text-ink/70 hover:border-accent/40 transition">微信快捷登录</button>
          </div>
          <p className="text-center text-xs text-ink/35 mt-5">登录即表示同意《用户协议》与《隐私政策》· 本页为演示 Demo</p>
        </div>
      </section>
    </main>
  );
}
