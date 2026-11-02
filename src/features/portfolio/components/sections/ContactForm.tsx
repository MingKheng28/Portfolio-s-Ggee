"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [state, setState] = useState<{ kind: "idle" | "success" | "error"; message: string }>({ kind: "idle", message: "" });
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setState({ kind: "idle", message: "" });
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          subject: values.get("subject"),
          message: values.get("message"),
          company: values.get("company")
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message ?? "Chưa gửi được tin nhắn. Hãy thử lại sau.");
      form.reset();
      setState({ kind: "success", message: "Đã gửi tin nhắn. Cảm ơn bạn đã liên hệ!" });
    } catch (cause) {
      setState({ kind: "error", message: cause instanceof Error ? cause.message : "Chưa gửi được tin nhắn. Hãy thử lại sau." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="contact-form__heading"><strong>Gửi lời nhắn</strong><span>Phản hồi sẽ được gửi tới hộp thư quản trị.</span></div>
      <label>Họ tên<input autoComplete="name" maxLength={160} name="name" required /></label>
      <label>Email<input autoComplete="email" maxLength={320} name="email" required type="email" /></label>
      <label>Tiêu đề <span>(không bắt buộc)</span><input maxLength={200} name="subject" /></label>
      <label>Nội dung<textarea maxLength={10000} minLength={10} name="message" required rows={4} /></label>
      <label aria-hidden="true" className="contact-form__trap" tabIndex={-1}>Company<input autoComplete="off" name="company" tabIndex={-1} /></label>
      {state.message && <p className={`contact-form__status is-${state.kind}`} role={state.kind === "error" ? "alert" : "status"}>{state.message}</p>}
      <button className="button button--light" disabled={sending} type="submit">{sending ? "Đang gửi…" : "Gửi tin nhắn"}<span aria-hidden="true">↗</span></button>
    </form>
  );
}
