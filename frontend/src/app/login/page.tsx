"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [isReg, setIsReg] = useState(false);
  const router = useRouter();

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
              <button onClick={() => setIsReg(false)} className={`rounded-lg py-2 transition ${isReg ? "text-ink/60" : "bg-accent text-white"}`}>登录</button>
              <button onClick={() => setIsReg(true)} className={`rounded-lg py-2 transition ${isReg ? "bg-accent text-white" : "text-ink/60"}`}>注册</button>
            </div>

            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => { e.preventDefault(); router.push("/profile"); }}
            >
              <div>
                <label className="tag text-ink/50 block mb-1.5">邮箱 / 用户名</label>
                <input type="text" required className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder="you@example.com" />
              </div>
              {isReg && (
                <div>
                  <label className="tag text-ink/50 block mb-1.5">昵称</label>
                  <input type="text" className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder="给自己起个名字" />
                </div>
              )}
              <div>
                <label className="tag text-ink/50 block mb-1.5">密码</label>
                <input type="password" required className="w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition" placeholder="至少 8 位" />
              </div>
              {!isReg && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-ink/55 cursor-pointer"><input type="checkbox" className="accent-accent" /> 记住我</label>
                  <a href="#" className="text-accent hover:underline">忘记密码?</a>
                </div>
              )}
              <button type="submit" className="w-full rounded-xl bg-ink text-white py-3 text-sm hover:bg-black transition active:scale-[0.99]">
                {isReg ? "创建账号" : "登录"}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-3 text-xs text-ink/35">
              <span className="flex-1 border-t border-ink/8" />或<span className="flex-1 border-t border-ink/8" />
            </div>
            <button className="mt-5 w-full rounded-xl hairline bg-white py-3 text-sm text-ink/70 hover:border-accent/40 transition">微信快捷登录</button>
          </div>
          <p className="text-center text-xs text-ink/35 mt-5">登录即表示同意《用户协议》与《隐私政策》· 本页为演示 Demo</p>
        </div>
      </section>
    </main>
  );
}
