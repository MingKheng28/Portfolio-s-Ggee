"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const payload = await response.json();
      if (!response.ok) {
        const message = typeof payload.error === "string" ? payload.error : payload.error?.message;
        throw new Error(typeof message === "string" ? message : "Không thể đăng nhập.");
      }
      router.replace("/admin/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đăng nhập.");
      setSubmitting(false);
    }
  }

  return (
    <form className="admin-login-form" onSubmit={submit}>
      <label htmlFor="admin-username">Tên đăng nhập</label>
      <input
        autoComplete="username"
        autoFocus
        autoCapitalize="none"
        autoCorrect="off"
        id="admin-username"
        name="username"
        onChange={(event) => setUsername(event.target.value)}
        required
        spellCheck={false}
        type="text"
        value={username}
      />

      <label htmlFor="admin-password">Mật khẩu</label>
      <input
        autoComplete="current-password"
        id="admin-password"
        name="password"
        onChange={(event) => setPassword(event.target.value)}
        required
        type="password"
        value={password}
      />

      {error && <p className="admin-form-error" role="alert">{error}</p>}

      <button className="admin-button admin-button--primary admin-login-form__submit" disabled={submitting} type="submit">
        <span>{submitting ? "Đang xác thực…" : "Vào trang quản trị"}</span>
        {!submitting && <span aria-hidden="true">↗</span>}
      </button>
      <p className="admin-login-form__note">Dùng thông tin đăng nhập được cấu hình riêng trên server.</p>
    </form>
  );
}
