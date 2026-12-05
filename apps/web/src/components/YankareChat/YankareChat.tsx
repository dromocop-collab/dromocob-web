"use client";

/**
 * cihaterdem.com canlı sohbeti → Yankare Medya canlı destek (chat_sessions, kaynak "cihaterdem_site").
 * Ziyaretçi Yankare Firebase projesinde anonim oturumla kendi chat_sessions/{uid} belgesine yazar;
 * yanıtlar Yankare › Destek'ten gelir ve canlı görünür. Kurallar Yankare firestore.rules'ta
 * (servishazir.com balonuyla aynı akış); bildirim için Yankare chat-notification çağrılır.
 */

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import type { FirebaseApp } from "firebase/app";
import type { Auth, User } from "firebase/auth";
import type { Firestore, Unsubscribe } from "firebase/firestore";
import { Check, Loader2, Send, X } from "lucide-react";
import { YANKARE_CHAT_NOTIFY_URL, YANKARE_CHAT_SOURCE, YANKARE_FIREBASE_CONFIG } from "@/lib/yankare";
import launcher from "@/components/ChatWidget/ChatWidget.module.css";
import s from "./YankareChat.module.css";

const STORAGE_KEY = "ce-yankare-chat";
const MAX_LENGTH = 1000;
/** Yankare firestore.rules: ziyaretçi en fazla 3 saniyede bir mesaj yazabilir. */
const SEND_INTERVAL_MS = 3000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9 +().-]+$/;

type Fb = {
  auth: Auth;
  db: Firestore;
  a: typeof import("firebase/auth");
  f: typeof import("firebase/firestore");
};

type Session = { status?: string; unreadVisitor?: number; lastMessageAt?: { toMillis?: () => number } };
type Message = { id: string; sender: "admin" | "visitor"; text: string; at: Date | null };

let fbPromise: Promise<Fb> | null = null;
function loadFirebase() {
  if (!fbPromise) {
    fbPromise = Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]).then(([appMod, a, f]) => {
      const existing = appMod.getApps().find((app) => app.name === "yankare-chat");
      const app: FirebaseApp = existing || appMod.initializeApp(YANKARE_FIREBASE_CONFIG, "yankare-chat");
      return { auth: a.getAuth(app), db: f.getFirestore(app), a, f };
    });
    fbPromise.catch(() => { fbPromise = null; });
  }
  return fbPromise;
}

function code(error: unknown) {
  return error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function YankareChat() {
  const [open, setOpen] = useState(false);
  const [fb, setFb] = useState<Fb | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [profile, setProfile] = useState({ name: "", phone: "", email: "", consent: false });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  const start = useCallback(async () => {
    try {
      setFb(await loadFirebase());
    } catch {
      setError("Canlı sohbete şu anda bağlanılamıyor. WhatsApp'tan yazabilirsiniz.");
    }
  }, []);

  // Daha önce yazışmış ziyaretçide okunmamış yanıt rozeti için arka planda bağlan; ?chat=open açar.
  useEffect(() => {
    let known = false;
    try { known = localStorage.getItem(STORAGE_KEY) === "1"; } catch { /* gizli pencere */ }
    const wantsOpen = new URLSearchParams(window.location.search).get("chat") === "open";
    if (wantsOpen) setOpen(true);
    if (known || wantsOpen) void start();
  }, [start]);

  useEffect(() => { if (open) void start(); }, [open, start]);

  useEffect(() => {
    if (!fb) return;
    return fb.a.onAuthStateChanged(fb.auth, setUser);
  }, [fb]);

  useEffect(() => {
    if (!fb || !open || user) return;
    fb.a.signInAnonymously(fb.auth).catch(() => setError("Canlı sohbete şu anda bağlanılamıyor. WhatsApp'tan yazabilirsiniz."));
  }, [fb, open, user]);

  useEffect(() => {
    if (!fb || !user) return;
    setSessionLoaded(false);
    return fb.f.onSnapshot(fb.f.doc(fb.db, "chat_sessions", user.uid), (snap) => {
      setSession(snap.exists() ? (snap.data() as Session) : null);
      setSessionLoaded(true);
      if (snap.exists()) { try { localStorage.setItem(STORAGE_KEY, "1"); } catch { /* sorun değil */ } }
    }, () => setSessionLoaded(true));
  }, [fb, user]);

  const hasSession = !!session;
  useEffect(() => {
    if (!fb || !user || !hasSession || !open) return;
    const q = fb.f.query(fb.f.collection(fb.db, "chat_sessions", user.uid, "messages"), fb.f.orderBy("createdAt", "asc"), fb.f.limitToLast(100));
    const unsub: Unsubscribe = fb.f.onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => {
        const data = d.data({ serverTimestamps: "estimate" });
        return {
          id: d.id,
          sender: data.sender === "admin" ? "admin" : "visitor",
          text: typeof data.text === "string" ? data.text : "",
          at: data.createdAt?.toDate ? data.createdAt.toDate() : null,
        };
      }));
    }, () => setError("Mesajlar yüklenemedi. Sayfayı yenileyip tekrar deneyin."));
    return unsub;
  }, [fb, user, hasSession, open]);

  // Açıkken gelen yanıtları okundu say.
  const unread = session?.unreadVisitor || 0;
  useEffect(() => {
    if (!fb || !user || !open || unread <= 0) return;
    fb.f.updateDoc(fb.f.doc(fb.db, "chat_sessions", user.uid), { unreadVisitor: 0, updatedAt: fb.f.serverTimestamp() }).catch(() => undefined);
  }, [fb, user, open, unread]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, open]);

  async function writeMessage(messageText: string, withProfile: boolean) {
    if (!fb || !user) throw new Error("not-ready");
    const { f, db } = fb;
    const sessionRef = f.doc(db, "chat_sessions", user.uid);
    const messageRef = f.doc(f.collection(db, "chat_sessions", user.uid, "messages"));
    await f.runTransaction(db, async (tx) => {
      const snap = await tx.get(sessionRef);
      if (snap.exists()) {
        const data = snap.data() as Session;
        tx.update(sessionRef, {
          ...(data.status === "closed" ? { status: "open" } : {}),
          lastMessage: messageText,
          lastMessageId: messageRef.id,
          lastMessageAt: f.serverTimestamp(),
          unreadAdmin: f.increment(1),
          updatedAt: f.serverTimestamp(),
        });
      } else {
        if (!withProfile) throw new Error("profile");
        tx.set(sessionRef, {
          ownerUid: user.uid,
          status: "open",
          source: YANKARE_CHAT_SOURCE,
          visitorName: profile.name.trim(),
          visitorEmail: profile.email.trim(),
          visitorPhone: profile.phone.trim(),
          consentAccepted: true,
          consentAcceptedAt: f.serverTimestamp(),
          lastMessage: messageText,
          lastMessageId: messageRef.id,
          lastMessageAt: f.serverTimestamp(),
          unreadAdmin: 1,
          unreadVisitor: 0,
          createdAt: f.serverTimestamp(),
          updatedAt: f.serverTimestamp(),
        });
      }
      tx.set(messageRef, { sender: "visitor", senderUid: user.uid, text: messageText, read: false, createdAt: f.serverTimestamp() });
    });
    return messageRef.id;
  }

  async function notify(messageId: string) {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      await fetch(YANKARE_CHAT_NOTIFY_URL, {
        method: "POST",
        headers: { authorization: `Bearer ${idToken}`, "content-type": "application/json" },
        body: JSON.stringify({ sessionId: user.uid, messageId }),
        keepalive: true,
      });
    } catch { /* bildirim gitmese de mesaj panelde görünür */ }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const messageText = text.trim();
    if (!messageText || sending) return;
    if (messageText.length > MAX_LENGTH) return setError(`Mesaj en fazla ${MAX_LENGTH} karakter olabilir.`);
    if (!hasSession) {
      if (profile.name.trim().length < 2) return setError("Adınızı yazın.");
      const digits = profile.phone.replace(/\D/g, "");
      if (!PHONE_PATTERN.test(profile.phone) || digits.length < 10 || digits.length > 15) return setError("Size dönebilmemiz için telefon numaranızı yazın.");
      if (profile.email.trim() && !EMAIL_PATTERN.test(profile.email.trim())) return setError("E-posta adresi geçersiz görünüyor.");
      if (!profile.consent) return setError("Devam etmek için onay kutusunu işaretleyin.");
    }
    setSending(true);
    setError("");
    try {
      const last = session?.lastMessageAt?.toMillis?.() || 0;
      const wait = last + SEND_INTERVAL_MS + 300 - Date.now();
      if (wait > 0) await sleep(Math.min(wait, SEND_INTERVAL_MS + 300));
      let id: string;
      try {
        id = await writeMessage(messageText, !hasSession);
      } catch (reason) {
        if (code(reason) !== "permission-denied") throw reason;
        await sleep(SEND_INTERVAL_MS + 500);
        id = await writeMessage(messageText, !hasSession);
      }
      setText("");
      void notify(id);
    } catch (reason) {
      setError(code(reason) === "unavailable" ? "Bağlantı yavaş görünüyor, tekrar deneyin." : "Mesaj gönderilemedi. Tekrar deneyin ya da WhatsApp'tan yazın.");
    } finally {
      setSending(false);
    }
  }

  const ready = !!fb && !!user && sessionLoaded;

  return (
    <div data-chat-widget-root>
      <button
        type="button"
        data-chat-launcher
        className={`${launcher.bubble} ${open ? launcher.bubbleOn : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Canlı sohbeti aç"
        aria-expanded={open}
      >
        <span className={launcher.bubbleAura} aria-hidden="true" />
        <span className={launcher.bubbleIcon} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/dromocob-app-icon-192.png" alt="" />
        </span>
        <span className={launcher.bubbleCopy} aria-hidden="true">
          <b>Canlı stüdyo</b>
          <small>Birlikte tasarlayalım</small>
        </span>
        <span className={launcher.onlineDot} aria-hidden="true" />
        {!open && unread > 0 ? <span className={launcher.badge}>{unread > 9 ? "9+" : unread}</span> : null}
      </button>

      {open ? (
        <section className={s.panel} role="dialog" aria-label="Canlı sohbet" data-nosnippet>
          <header className={s.head}>
            <div>
              <b>Cihat Erdem Studio</b>
              <small><i /> Genelde birkaç dakika içinde yanıt veririz</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Sohbeti kapat"><X /></button>
          </header>

          <div className={s.thread} ref={threadRef}>
            <p className={`${s.msg} ${s.admin}`}>Merhaba 👋 Projenizi birkaç cümleyle anlatın; doğru tasarım ve teklifle dönelim.</p>
            {messages.map((message) => (
              <p key={message.id} className={`${s.msg} ${message.sender === "admin" ? s.admin : s.visitor}`}>
                {message.text}
                {message.at ? <time>{message.at.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</time> : null}
              </p>
            ))}
            {session?.status === "closed" ? <p className={s.note}>Bu görüşme kapatıldı. Yeni mesaj yazarsanız yeniden açılır.</p> : null}
            {!ready && !error ? <p className={s.note}><Loader2 className={s.spin} /> Bağlanıyor…</p> : null}
          </div>

          <form className={s.form} onSubmit={submit}>
            {ready && !hasSession ? (
              <div className={s.profile}>
                <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Adınız *" autoComplete="name" maxLength={120} />
                <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Telefon *" autoComplete="tel" inputMode="tel" maxLength={30} />
                <input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="E-posta (isteğe bağlı)" autoComplete="email" inputMode="email" maxLength={180} />
                <label className={s.consent}>
                  <input type="checkbox" checked={profile.consent} onChange={(e) => setProfile({ ...profile, consent: e.target.checked })} />
                  <i><Check /></i>
                  <span>Bilgilerimin bu görüşme için kullanılmasını kabul ediyorum.</span>
                </label>
              </div>
            ) : null}
            {error ? <p className={s.error}>{error}</p> : null}
            <div className={s.composer}>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                placeholder={hasSession ? "Mesajınızı yazın…" : "Örn: Butik otelim için rezervasyonlu bir site istiyorum"}
                rows={2}
                maxLength={MAX_LENGTH}
                disabled={!ready}
              />
              <button type="submit" disabled={!ready || sending || !text.trim()} aria-label="Gönder">
                {sending ? <Loader2 className={s.spin} /> : <Send />}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
