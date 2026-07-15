"use client";

import { useEffect, useRef, useState } from "react";
import { chatStream, type ChatCitation, type ChatMessage } from "@/lib/api";

/** 一条展示消息:在 ChatMessage 基础上带该轮的引用来源 */
type Turn = ChatMessage & { citations?: ChatCitation[]; grounded?: boolean };

const SAMPLE = "我本科双非,数学还行,想考计算机学硕,北邮和华科怎么选?";

/**
 * 首页流式问答框。调后端 /api/chat(SSE 透传 RAG 服务),逐 token 渲染,
 * 结束附引用来源。无数据时后端回 grounded=false,如实展示不编造。
 */
export default function ChatBox() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 新消息滚到底
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  // 卸载时中断在途请求
  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(question: string) {
    const q = question.trim();
    if (!q || streaming) return;
    setInput("");

    // history = 本轮之前的完整对话(与后端契约对齐)
    const history: ChatMessage[] = turns.map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, { role: "user", content: q }, { role: "assistant", content: "" }]);
    setStreaming(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // 把增量写进最后一条 assistant 消息
    const patchLast = (fn: (t: Turn) => Turn) =>
      setTurns((prev) => {
        const next = [...prev];
        next[next.length - 1] = fn(next[next.length - 1]);
        return next;
      });

    try {
      await chatStream(
        q,
        history,
        {
          onToken: (text) => patchLast((t) => ({ ...t, content: t.content + text })),
          onDone: (info) => patchLast((t) => ({ ...t, citations: info.citations, grounded: info.grounded })),
          onError: (msg) => patchLast((t) => ({ ...t, content: t.content || `⚠ ${msg}` })),
        },
        ctrl.signal,
      );
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        patchLast((t) => ({ ...t, content: t.content || "⚠ 网络错误,请稍后重试" }));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  return (
    <div className="rounded-2_5xl bg-white hairline card-soft p-5 md:p-6 flex flex-col">
      <div ref={scrollRef} className="space-y-4 max-h-[420px] overflow-y-auto">
        {turns.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-ink/45">问点关于考研择校的问题,答案都带数据来源。</p>
            <button
              onClick={() => send(SAMPLE)}
              className="mt-4 text-sm text-accent hover:text-accent-deep hairline rounded-full px-4 py-1.5 transition"
            >
              试试:{SAMPLE}
            </button>
          </div>
        )}

        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-accent text-white text-sm px-4 py-3 leading-relaxed whitespace-pre-wrap">
                {t.content}
              </div>
            </div>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="grid place-items-center w-8 h-8 rounded-full bg-ink text-white text-xs shrink-0 font-serif">研</span>
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-paper hairline text-sm px-4 py-3 leading-relaxed text-ink/80">
                {t.content ? (
                  <p className="whitespace-pre-wrap">{t.content}</p>
                ) : (
                  <span className="inline-flex gap-1 text-ink/30">
                    <span className="animate-pulse">·</span>
                    <span className="animate-pulse [animation-delay:150ms]">·</span>
                    <span className="animate-pulse [animation-delay:300ms]">·</span>
                  </span>
                )}
                {t.citations && t.citations.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {t.citations.map((c) => (
                      <span
                        key={c.chunk_id}
                        title={c.content}
                        className="tag rounded-full bg-accent-soft text-accent px-2 py-0.5 cursor-help"
                      >
                        来源 #{c.source_id}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ),
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-4 flex items-center gap-2 rounded-xl bg-paper hairline p-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
          className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 px-2 py-1.5 disabled:opacity-50"
          placeholder={streaming ? "回答生成中…" : "输入你的择校问题,例如「北大计算机复试线」"}
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="grid place-items-center w-9 h-9 rounded-lg bg-accent text-white hover:bg-accent-deep transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ↑
        </button>
      </form>
    </div>
  );
}
