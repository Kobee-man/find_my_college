/* ============================================================
   研径 · 前端认证(客户端)
   - token 存 localStorage
   - 封装注册 / 登录 / 取当前用户
   - authFetch 自动带 Bearer 头
   仅在 Client Component 使用(依赖 localStorage)。
   后端契约见 docs/09-api-contract.md 用户系统。
   ============================================================ */
const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8080/api";
const TOKEN_KEY = "kaoyan_token";

export type UserInfo = {
  id: number;
  nickname: string;
  username: string;
  role: string;
};

type Envelope<T> = { code: number; message: string | null; data: T };

/** 登录态变化事件名:Navbar 等组件订阅它即时更新 UI */
export const AUTH_EVENT = "kaoyan-auth-change";

function emitAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

/** 存 token */
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  emitAuthChange();
}

/** 取 token,未登录返回 null */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/** 清除 token(退出登录) */
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  emitAuthChange();
}

/** 已登录? */
export function isLoggedIn(): boolean {
  return !!getToken();
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const env = (await res.json()) as Envelope<T>;
  if (env.code !== 0) {
    throw new Error(env.message ?? `请求失败 code=${env.code}`);
  }
  return env.data;
}

export const auth = {
  /** 注册,返回新用户 id */
  async register(req: { username: string; email?: string; password: string; nickname?: string }): Promise<number> {
    const data = await postJson<{ userId: number }>("/auth/register", req);
    return data.userId;
  },

  /** 登录:成功后存 token,返回用户信息 */
  async login(account: string, password: string, remember = false): Promise<UserInfo> {
    const data = await postJson<{ token: string; expiresIn: number; user: UserInfo }>(
      "/auth/login",
      { account, password, remember }
    );
    setToken(data.token);
    return data.user;
  },

  /** 取当前登录用户;未登录或失效抛错 */
  async me(): Promise<UserInfo> {
    const token = getToken();
    if (!token) throw new Error("未登录");
    const res = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const env = (await res.json()) as Envelope<UserInfo>;
    if (env.code !== 0) throw new Error(env.message ?? "登录已失效");
    return env.data;
  },

  /** 退出登录 */
  logout() {
    clearToken();
  },
};
