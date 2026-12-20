import { AnimatePresence, motion } from "motion/react";
import { StrictMode, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  deriveKey,
  generate,
  isSealed,
  type Item,
  type Key,
  loadSealed,
  merge,
  newSalt,
  open,
  type Sealed,
  STRENGTH_COLOR,
  STRENGTH_LABEL,
  seal,
  storeSealed,
  strength,
  type VaultData,
  wipe,
} from "./crypto";

const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;
const IDLE_LOCK_MS = 5 * 60_000; // 손대지 않으면 잠금
const HIDDEN_LOCK_MS = 30_000; // 다른 앱에 이만큼 있다 오면 잠금
const CLIP_CLEAR_MS = 30_000;
const BACKUP_KEY = "vault.lastBackup";
const MIN_MASTER = 8;

/* ------------------------------------------------------------------ */
/* 작은 부품                                                           */
/* ------------------------------------------------------------------ */

function Btn({
  children,
  onClick,
  kind = "ghost",
  disabled,
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const look =
    kind === "primary"
      ? "bg-[#4f7cff] text-white"
      : kind === "danger"
        ? "bg-[#f04452]/15 text-[#ff8a94]"
        : "bg-white/[0.07] text-white/80";
  return (
    <motion.button
      className={`rounded-xl px-4 py-2.5 font-semibold text-[14px] disabled:opacity-40 ${look} ${className}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
      whileTap={disabled ? undefined : { scale: 0.96 }}
    >
      {children}
    </motion.button>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  autoFocus,
  autoComplete = "off",
  right,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  right?: ReactNode;
  inputMode?: "text" | "url" | "email";
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12.5px] text-white/50">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#11141a] px-3 focus-within:border-[#4f7cff]/70">
        <input
          autoCapitalize="off"
          autoComplete={autoComplete}
          autoCorrect="off"
          // biome-ignore lint/a11y/noAutofocus: 잠금 화면에서 바로 입력
          autoFocus={autoFocus}
          className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/25"
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          type={type}
          value={value}
        />
        {right}
      </div>
    </label>
  );
}

function StrengthBar({ pw }: { pw: string }) {
  const s = strength(pw);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            animate={{ background: pw && i <= s ? STRENGTH_COLOR[s] : "rgba(255,255,255,0.08)" }}
            className="h-1.5 flex-1 rounded-full"
            key={i}
          />
        ))}
      </div>
      {pw && (
        <div className="mt-1 text-[11.5px]" style={{ color: STRENGTH_COLOR[s] }}>
          {STRENGTH_LABEL[s]}
        </div>
      )}
    </div>
  );
}

function Eye({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      aria-label={on ? "숨기기" : "보기"}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-white/45 active:bg-white/10"
      onClick={onClick}
      type="button"
    >
      <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {on && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}

function Sheet({ open: isOpen, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            animate={{ y: 0 }}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.08] bg-[#171a21] p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-3xl"
            exit={{ y: "100%" }}
            initial={{ y: "100%" }}
            onClick={(e) => e.stopPropagation()}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-[18px] text-white">{title}</h2>
              <button
                aria-label="닫기"
                className="grid size-8 place-items-center rounded-lg text-[20px] text-white/50 active:bg-white/10"
                onClick={onClose}
                type="button"
              >
                ×
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

let toastSet: ((t: string | null) => void) | null = null;
let toastTimer = 0;
function toast(t: string) {
  clearTimeout(toastTimer);
  toastSet?.(t);
  toastTimer = window.setTimeout(() => toastSet?.(null), 2200);
}
function Toast() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    toastSet = setT;
    return () => {
      toastSet = null;
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center pb-[max(24px,env(safe-area-inset-bottom))]">
      <AnimatePresence>
        {t && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="rounded-full bg-white px-4 py-2 font-semibold text-[13.5px] text-[#11141a] shadow-lg"
            exit={{ opacity: 0, y: 12 }}
            initial={{ opacity: 0, y: 12 }}
            transition={SPRING}
          >
            {t}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

async function copyText(text: string, label: string, sensitive: boolean) {
  try {
    await navigator.clipboard.writeText(text);
    toast(sensitive ? `${label} 복사됨 · 30초 뒤 지워져요` : `${label} 복사됨`);
    if (sensitive) {
      setTimeout(async () => {
        try {
          // 그사이 다른 걸 복사했으면 건드리지 않는다 (읽기 권한이 없으면 그냥 지움)
          const now = await navigator.clipboard.readText().catch(() => text);
          if (now === text) await navigator.clipboard.writeText("");
        } catch {
          /* 화면이 꺼져 있으면 못 지울 수 있음 */
        }
      }, CLIP_CLEAR_MS);
    }
  } catch {
    toast("복사하지 못했어요");
  }
}

const COLORS = ["#4f7cff", "#f04452", "#22c55e", "#f7931a", "#a855f7", "#06b6d4", "#eab308", "#ec4899"];
function colorOf(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

function ago(t: number | null) {
  if (!t) return "없음";
  const m = Math.floor((Date.now() - t) / 60_000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

function readLastBackup() {
  const v = Number(localStorage.getItem(BACKUP_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

function downloadBackup(s: Sealed) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const name = `vault-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  localStorage.setItem(BACKUP_KEY, String(Date.now()));
}

/* ------------------------------------------------------------------ */
/* 백업 불러오기                                                       */
/* ------------------------------------------------------------------ */

function ImportPanel({ onOpened }: { onOpened: (s: Sealed, data: VaultData, key: Key) => Promise<void> }) {
  const [sealed, setSealed] = useState<Sealed | null>(null);
  const [text, setText] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const accept = (raw: string) => {
    try {
      const v = JSON.parse(raw.trim());
      if (!isSealed(v)) throw new Error();
      setSealed(v);
      setErr("");
    } catch {
      setErr("금고 백업 파일이 아니에요.");
    }
  };

  if (!sealed) {
    return (
      <div className="space-y-3">
        <input
          accept="application/json,.json,text/plain"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) accept(await f.text());
            e.target.value = "";
          }}
          ref={fileRef}
          type="file"
        />
        <Btn className="w-full" kind="primary" onClick={() => fileRef.current?.click()}>
          백업 파일 고르기
        </Btn>
        <div className="text-center text-[12px] text-white/35">또는 백업 글자를 붙여넣기</div>
        <textarea
          className="h-24 w-full rounded-xl border border-white/[0.08] bg-[#11141a] p-3 font-mono text-[12px] text-white/80 outline-none focus:border-[#4f7cff]/70"
          onChange={(e) => setText(e.target.value)}
          placeholder='{"app":"quant-lounge-vault", …}'
          spellCheck={false}
          value={text}
        />
        <Btn className="w-full" disabled={!text.trim()} onClick={() => accept(text)}>
          붙여넣은 글자로 불러오기
        </Btn>
        {err && <p className="text-[13px] text-[#ff8a94]">{err}</p>}
      </div>
    );
  }
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        const r = await open(sealed, pw);
        if (!r) {
          setErr("이 백업의 마스터 비밀번호가 아니에요.");
          setBusy(false);
          return;
        }
        await onOpened(sealed, r.data, r.key);
        setBusy(false);
      }}
    >
      <p className="text-[13px] text-white/55">
        {new Date(sealed.savedAt).toLocaleString("ko-KR")}에 만든 백업이에요. 백업할 때 쓰던 마스터 비밀번호를 넣어주세요.
      </p>
      <Field autoComplete="current-password" autoFocus label="백업의 마스터 비밀번호" onChange={setPw} type="password" value={pw} />
      {err && <p className="text-[13px] text-[#ff8a94]">{err}</p>}
      <Btn className="w-full" disabled={!pw || busy} kind="primary" type="submit">
        {busy ? "여는 중…" : "열기"}
      </Btn>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* 처음 만들기 · 잠금 화면                                             */
/* ------------------------------------------------------------------ */

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <motion.div animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 16 }} transition={SPRING}>
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-[#4f7cff]/15 text-[22px]">🔐</div>
          <div>
            <h1 className="font-bold text-[22px] text-white">내 금고</h1>
            <p className="text-[12.5px] text-white/40">이 기기 안에서만 잠가서 보관해요</p>
          </div>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

function Setup({ onReady }: { onReady: (data: VaultData, key: Key) => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const s = strength(pw);
  const ok = pw.length >= MIN_MASTER && s >= 2 && pw === pw2 && agree;

  if (importing) {
    return (
      <Shell>
        <h2 className="mb-3 font-semibold text-[16px] text-white">백업으로 시작하기</h2>
        <ImportPanel
          onOpened={async (sealed, data, key) => {
            storeSealed(sealed);
            onReady(data, key);
          }}
        />
        <button className="mt-4 text-[13px] text-white/45 underline" onClick={() => setImporting(false)} type="button">
          새로 만들기로 돌아가기
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok) return;
          setBusy(true);
          const key = await deriveKey(pw, newSalt());
          const data: VaultData = { v: 1, items: [], deleted: {} };
          storeSealed(await seal(data, key));
          onReady(data, key);
        }}
      >
        <p className="text-[14px] text-white/70 leading-relaxed">
          금고를 열 <b className="text-white">마스터 비밀번호</b>를 정해주세요. 이것 하나만 기억하면 돼요.
        </p>
        <div>
          <Field
            autoComplete="new-password"
            label={`마스터 비밀번호 (${MIN_MASTER}자 이상)`}
            onChange={setPw}
            right={<Eye on={show} onClick={() => setShow((v) => !v)} />}
            type={show ? "text" : "password"}
            value={pw}
          />
          <StrengthBar pw={pw} />
          {pw && s < 2 && <p className="mt-1 text-[12px] text-white/45">문장처럼 길게 만들면 기억하기 쉽고 강해요. 예: 우리집강아지는3살!</p>}
        </div>
        <Field
          autoComplete="new-password"
          label="한 번 더"
          onChange={setPw2}
          type={show ? "text" : "password"}
          value={pw2}
        />
        {pw2 && pw !== pw2 && <p className="-mt-2 text-[12.5px] text-[#ff8a94]">두 비밀번호가 달라요.</p>}
        <label className="flex items-start gap-2.5 rounded-xl bg-[#f04452]/10 p-3 text-[13px] text-[#ffb3ba] leading-relaxed">
          <input checked={agree} className="mt-0.5 size-4 accent-[#f04452]" onChange={(e) => setAgree(e.target.checked)} type="checkbox" />
          <span>
            마스터 비밀번호는 어디에도 저장되지 않아요. <b>잊어버리면 아무도 복구할 수 없다</b>는 걸 알고 있어요.
          </span>
        </label>
        <Btn className="w-full" disabled={!ok || busy} kind="primary" type="submit">
          {busy ? "만드는 중…" : "금고 만들기"}
        </Btn>
      </form>
      <button className="mt-5 w-full text-center text-[13px] text-white/45 underline" onClick={() => setImporting(true)} type="button">
        다른 기기의 백업 파일로 시작하기
      </button>
    </Shell>
  );
}

function Locked({ sealed, onOpen, onWiped }: { sealed: Sealed; onOpen: (data: VaultData, key: Key) => void; onWiped: () => void }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [fails, setFails] = useState(0);
  const [wiping, setWiping] = useState(false);
  const [confirm, setConfirm] = useState("");

  return (
    <Shell>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!pw || busy) return;
          setBusy(true);
          setErr("");
          // 여러 번 틀리면 조금씩 기다리게
          if (fails >= 3) await new Promise((r) => setTimeout(r, Math.min(8000, 1000 * 2 ** (fails - 3))));
          const r = await open(sealed, pw);
          setBusy(false);
          if (!r) {
            setFails((f) => f + 1);
            setErr("비밀번호가 맞지 않아요.");
            setPw("");
            return;
          }
          onOpen(r.data, r.key);
        }}
      >
        <Field
          autoComplete="current-password"
          autoFocus
          label="마스터 비밀번호"
          onChange={setPw}
          right={<Eye on={show} onClick={() => setShow((v) => !v)} />}
          type={show ? "text" : "password"}
          value={pw}
        />
        <AnimatePresence>
          {err && (
            <motion.p animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }} className="text-[13px] text-[#ff8a94]" initial={{ opacity: 0 }}>
              {err}
              {fails >= 3 && " 잠시 기다렸다 확인해요."}
            </motion.p>
          )}
        </AnimatePresence>
        <Btn className="w-full" disabled={!pw || busy} kind="primary" type="submit">
          {busy ? "여는 중…" : "열기"}
        </Btn>
      </form>
      <div className="mt-8 text-center">
        {!wiping ? (
          <button className="text-[12.5px] text-white/30 underline" onClick={() => setWiping(true)} type="button">
            마스터 비밀번호를 잊었어요
          </button>
        ) : (
          <div className="space-y-3 rounded-2xl bg-white/[0.04] p-4 text-left">
            <p className="text-[13px] text-white/60 leading-relaxed">
              마스터 비밀번호는 복구할 수 없어요. 이 기기의 금고를 지우고 새로 만들 수만 있어요. 지우려면 아래에{" "}
              <b className="text-white">삭제</b>라고 적어주세요.
            </p>
            <Field label="확인" onChange={setConfirm} value={confirm} />
            <div className="flex gap-2">
              <Btn className="flex-1" onClick={() => setWiping(false)}>
                취소
              </Btn>
              <Btn
                className="flex-1"
                disabled={confirm !== "삭제"}
                kind="danger"
                onClick={() => {
                  wipe();
                  onWiped();
                }}
              >
                금고 지우기
              </Btn>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* 항목 편집                                                           */
/* ------------------------------------------------------------------ */

function Editor({
  item,
  onSave,
  onDelete,
  onClose,
}: {
  item: Item | null;
  onSave: (i: Omit<Item, "id" | "createdAt" | "updatedAt"> & { id?: string }) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [site, setSite] = useState(item?.site ?? "");
  const [url, setUrl] = useState(item?.url ?? "");
  const [username, setUsername] = useState(item?.username ?? "");
  const [password, setPassword] = useState(item?.password ?? "");
  const [memo, setMemo] = useState(item?.memo ?? "");
  const [show, setShow] = useState(!item);
  const [len, setLen] = useState(16);
  const [sym, setSym] = useState(true);
  const [delAsk, setDelAsk] = useState(false);

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!site.trim()) return;
        onSave({ id: item?.id, site: site.trim(), url: url.trim(), username, password, memo, fav: item?.fav ?? false });
      }}
    >
      <Field autoFocus={!item} label="사이트 이름" onChange={setSite} placeholder="예: 네이버" value={site} />
      <Field inputMode="url" label="주소 (선택)" onChange={setUrl} placeholder="naver.com" value={url} />
      <Field label="아이디" onChange={setUsername} value={username} />
      <div>
        <Field
          autoComplete="new-password"
          label="비밀번호"
          onChange={setPassword}
          right={<Eye on={show} onClick={() => setShow((v) => !v)} />}
          type={show ? "text" : "password"}
          value={password}
        />
        <StrengthBar pw={password} />
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.04] p-2.5 text-[12.5px] text-white/60">
          <Btn
            className="!px-3 !py-1.5 !text-[12.5px]"
            onClick={() => {
              setPassword(generate(len, sym));
              setShow(true);
            }}
          >
            🎲 강력한 비밀번호 만들기
          </Btn>
          <label className="flex items-center gap-1.5">
            길이
            <select
              className="rounded-lg bg-[#11141a] px-1.5 py-1 text-white"
              onChange={(e) => setLen(Number(e.target.value))}
              value={len}
            >
              {[12, 14, 16, 20, 24, 32].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5">
            <input checked={sym} className="accent-[#4f7cff]" onChange={(e) => setSym(e.target.checked)} type="checkbox" />
            특수문자
          </label>
        </div>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[12.5px] text-white/50">메모 (선택)</span>
        <textarea
          className="h-20 w-full rounded-xl border border-white/[0.08] bg-[#11141a] p-3 text-[14px] text-white outline-none focus:border-[#4f7cff]/70"
          onChange={(e) => setMemo(e.target.value)}
          placeholder="보안 질문 답, 2단계 인증 복구 코드 등"
          value={memo}
        />
      </label>
      <div className="flex gap-2 pt-1">
        {onDelete &&
          (delAsk ? (
            <Btn kind="danger" onClick={onDelete}>
              정말 삭제
            </Btn>
          ) : (
            <Btn kind="danger" onClick={() => setDelAsk(true)}>
              삭제
            </Btn>
          ))}
        <Btn className="ml-auto" onClick={onClose}>
          취소
        </Btn>
        <Btn disabled={!site.trim()} kind="primary" type="submit">
          저장
        </Btn>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* 금고 화면                                                           */
/* ------------------------------------------------------------------ */

function Row({
  item,
  open: isOpen,
  onToggle,
  onEdit,
  onFav,
  warn,
}: {
  item: Item;
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onFav: () => void;
  warn: string | null;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!isOpen) setShow(false);
  }, [isOpen]);
  const href = item.url ? (/^https?:\/\//i.test(item.url) ? item.url : `https://${item.url}`) : null;
  return (
    <motion.div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#171a21]" layout transition={SPRING}>
      <button className="flex w-full items-center gap-3 px-3.5 py-3 text-left" onClick={onToggle} type="button">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-xl font-bold text-[16px] text-white"
          style={{ background: colorOf(item.site) }}
        >
          {item.site.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-semibold text-[15px] text-white">{item.site}</span>
            {item.fav && <span className="text-[12px]">⭐</span>}
            {warn && <span className="shrink-0 rounded-full bg-[#f7931a]/15 px-1.5 py-0.5 text-[10.5px] text-[#ffc98a]">{warn}</span>}
          </span>
          <span className="block truncate text-[13px] text-white/45">{item.username || "아이디 없음"}</span>
        </span>
        <motion.span animate={{ rotate: isOpen ? 90 : 0 }} className="text-[12px] text-white/30" transition={SPRING}>
          ▶
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="space-y-2 border-white/[0.06] border-t px-3.5 pt-3 pb-3.5">
              <div className="flex items-center gap-2 rounded-xl bg-[#11141a] px-3 py-2">
                <span className="w-14 shrink-0 text-[12px] text-white/40">아이디</span>
                <span className="min-w-0 flex-1 truncate font-mono text-[14px] text-white/85">{item.username || "—"}</span>
                <Btn className="!px-3 !py-1.5 !text-[12.5px]" disabled={!item.username} onClick={() => copyText(item.username, "아이디", false)}>
                  복사
                </Btn>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-[#11141a] px-3 py-2">
                <span className="w-14 shrink-0 text-[12px] text-white/40">비밀번호</span>
                <span className="min-w-0 flex-1 truncate font-mono text-[14px] text-white/85">
                  {item.password ? (show ? item.password : "••••••••••") : "—"}
                </span>
                <Eye on={show} onClick={() => setShow((v) => !v)} />
                <Btn
                  className="!px-3 !py-1.5 !text-[12.5px]"
                  disabled={!item.password}
                  kind="primary"
                  onClick={() => copyText(item.password, "비밀번호", true)}
                >
                  복사
                </Btn>
              </div>
              {item.memo && (
                <div className="whitespace-pre-wrap break-words rounded-xl bg-[#11141a] px-3 py-2 text-[13px] text-white/65">{item.memo}</div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {href && (
                  <a
                    className="rounded-xl bg-white/[0.07] px-3 py-1.5 font-semibold text-[12.5px] text-white/80"
                    href={href}
                    referrerPolicy="no-referrer"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    사이트 열기 ↗
                  </a>
                )}
                <Btn className="!px-3 !py-1.5 !text-[12.5px]" onClick={onFav}>
                  {item.fav ? "⭐ 즐겨찾기 해제" : "☆ 즐겨찾기"}
                </Btn>
                <Btn className="!ml-auto !px-3 !py-1.5 !text-[12.5px]" onClick={onEdit}>
                  수정
                </Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

type SheetKind = null | { kind: "edit"; item: Item | null } | { kind: "menu" } | { kind: "import" } | { kind: "master" } | { kind: "wipe" };

function Vault({
  data,
  setData,
  keyRef,
  onLock,
  onWiped,
}: {
  data: VaultData;
  setData: (d: VaultData) => void;
  keyRef: { current: Key | null };
  onLock: () => void;
  onWiped: () => void;
}) {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [filter, setFilter] = useState<"all" | "warn">("all");
  const [lastBackup, setLastBackup] = useState(readLastBackup);

  const save = useCallback(
    async (d: VaultData) => {
      setData(d);
      if (keyRef.current) storeSealed(await seal(d, keyRef.current));
    },
    [setData, keyRef]
  );

  // 약하거나 다른 사이트와 같은 비밀번호
  const warns = useMemo(() => {
    const count = new Map<string, number>();
    for (const i of data.items) if (i.password) count.set(i.password, (count.get(i.password) ?? 0) + 1);
    const m = new Map<string, string>();
    for (const i of data.items) {
      if (!i.password) continue;
      if ((count.get(i.password) ?? 0) > 1) m.set(i.id, "같은 비번");
      else if (strength(i.password) <= 1) m.set(i.id, "약한 비번");
    }
    return m;
  }, [data.items]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.items
      .filter((i) => filter === "all" || warns.has(i.id))
      .filter((i) => !t || `${i.site} ${i.url} ${i.username} ${i.memo}`.toLowerCase().includes(t))
      .sort((a, b) => Number(b.fav) - Number(a.fav) || a.site.localeCompare(b.site, "ko"));
  }, [data.items, q, filter, warns]);

  const lastChange = Math.max(0, ...data.items.map((i) => i.updatedAt), ...Object.values(data.deleted));
  const needBackup = data.items.length > 0 && (!lastBackup || lastChange > lastBackup);

  const exportNow = () => {
    const s = loadSealed();
    if (!s) return;
    downloadBackup(s);
    setLastBackup(readLastBackup());
    toast("백업 파일을 내려받았어요");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pt-[max(16px,env(safe-area-inset-top))] pb-28">
      <header className="sticky top-0 z-20 -mx-4 bg-[#0e1014]/90 px-4 pt-3 pb-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <h1 className="font-bold text-[20px] text-white">🔐 내 금고</h1>
          <span className="text-[13px] text-white/35 tabular-nums">{data.items.length}개</span>
          <div className="ml-auto flex gap-1.5">
            <Btn className="!px-3 !py-2 !text-[13px]" onClick={() => setSheet({ kind: "menu" })}>
              ⋯ 설정
            </Btn>
            <Btn className="!px-3 !py-2 !text-[13px]" onClick={onLock}>
              🔒 잠그기
            </Btn>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#11141a] px-3">
          <span className="text-white/35">⌕</span>
          <input
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/25"
            onChange={(e) => setQ(e.target.value)}
            placeholder="사이트, 아이디로 찾기"
            type="search"
            value={q}
          />
        </div>
        {warns.size > 0 && (
          <div className="mt-2 flex gap-1.5">
            {(
              [
                ["all", "전체"],
                ["warn", `⚠ 점검 필요 ${warns.size}`],
              ] as const
            ).map(([id, label]) => (
              <button
                className={`rounded-full px-3 py-1 font-semibold text-[12.5px] ${filter === id ? "bg-white text-[#11141a]" : "bg-white/[0.06] text-white/60"}`}
                key={id}
                onClick={() => setFilter(id)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <AnimatePresence>
        {needBackup && (
          <motion.div
            animate={{ opacity: 1, height: "auto" }}
            className="overflow-hidden"
            exit={{ opacity: 0, height: 0 }}
            initial={{ opacity: 0, height: 0 }}
          >
            <div className="mt-2 mb-1 flex items-center gap-3 rounded-2xl bg-[#f7931a]/10 px-4 py-3 text-[13px] text-[#ffc98a]">
              <span className="flex-1">
                {lastBackup ? "마지막 백업 뒤에 바뀐 게 있어요." : "아직 백업이 없어요."} 휴대폰을 바꾸거나 캐시를 지우면 사라져요.
              </span>
              <Btn className="!px-3 !py-1.5 !text-[12.5px] shrink-0" kind="primary" onClick={exportNow}>
                백업
              </Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-2 space-y-2">
        <AnimatePresence initial={false}>
          {list.map((i) => (
            <motion.div animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }} initial={{ opacity: 0 }} key={i.id} layout>
              <Row
                item={i}
                onEdit={() => setSheet({ kind: "edit", item: i })}
                onFav={() =>
                  save({
                    ...data,
                    items: data.items.map((x) => (x.id === i.id ? { ...x, fav: !x.fav, updatedAt: Date.now() } : x)),
                  })
                }
                onToggle={() => setOpenId((o) => (o === i.id ? null : i.id))}
                open={openId === i.id}
                warn={warns.get(i.id) ?? null}
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {data.items.length === 0 && (
          <div className="mt-16 text-center text-[14px] text-white/40 leading-relaxed">
            아직 저장한 사이트가 없어요.
            <br />
            아래 <b className="text-white/70">+ 추가</b>를 눌러 시작하세요.
          </div>
        )}
        {data.items.length > 0 && list.length === 0 && <div className="mt-10 text-center text-[14px] text-white/40">찾는 사이트가 없어요.</div>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[max(20px,env(safe-area-inset-bottom))]">
        <motion.button
          className="rounded-full bg-[#4f7cff] px-6 py-3.5 font-bold text-[15px] text-white shadow-[0_12px_30px_-10px_rgba(79,124,255,0.8)]"
          onClick={() => setSheet({ kind: "edit", item: null })}
          type="button"
          whileTap={{ scale: 0.94 }}
        >
          + 추가
        </motion.button>
      </div>

      <Sheet
        onClose={() => setSheet(null)}
        open={sheet?.kind === "edit"}
        title={sheet?.kind === "edit" && sheet.item ? "수정" : "사이트 추가"}
      >
        {sheet?.kind === "edit" && (
          <Editor
            item={sheet.item}
            key={sheet.item?.id ?? "new"}
            onClose={() => setSheet(null)}
            onDelete={
              sheet.item
                ? () => {
                    const id = sheet.item?.id as string;
                    save({ ...data, items: data.items.filter((x) => x.id !== id), deleted: { ...data.deleted, [id]: Date.now() } });
                    setSheet(null);
                    toast("삭제했어요");
                  }
                : undefined
            }
            onSave={(v) => {
              const now = Date.now();
              if (v.id) {
                save({ ...data, items: data.items.map((x) => (x.id === v.id ? { ...x, ...v, id: x.id, updatedAt: now } : x)) });
              } else {
                const id = crypto.randomUUID();
                save({ ...data, items: [...data.items, { ...v, id, createdAt: now, updatedAt: now }] });
                setOpenId(id);
              }
              setSheet(null);
              toast("저장했어요");
            }}
          />
        )}
      </Sheet>

      <Sheet onClose={() => setSheet(null)} open={sheet?.kind === "menu"} title="설정">
        <div className="space-y-2">
          <div className="rounded-2xl bg-white/[0.04] p-4">
            <div className="font-semibold text-[14px] text-white">다른 기기에서 쓰기 · 백업</div>
            <p className="mt-1 text-[12.5px] text-white/45 leading-relaxed">
              백업은 잠긴 상태 그대로라 마스터 비밀번호 없이는 못 열어요. 다른 기기에서 이 주소를 열고 "백업 파일로
              시작하기"로 불러오면 돼요. 마지막 백업: <b className="text-white/70">{ago(lastBackup)}</b>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Btn kind="primary" onClick={exportNow}>
                파일로 내보내기
              </Btn>
              <Btn
                onClick={() => {
                  const s = loadSealed();
                  if (!s) return;
                  copyText(JSON.stringify(s), "백업 글자", false);
                  localStorage.setItem(BACKUP_KEY, String(Date.now()));
                  setLastBackup(readLastBackup());
                }}
              >
                글자로 복사
              </Btn>
              <Btn className="col-span-2" onClick={() => setSheet({ kind: "import" })}>
                다른 기기 백업 합치기
              </Btn>
            </div>
          </div>
          <Btn className="w-full" onClick={() => setSheet({ kind: "master" })}>
            마스터 비밀번호 바꾸기
          </Btn>
          <Btn className="w-full" kind="danger" onClick={() => setSheet({ kind: "wipe" })}>
            이 기기에서 금고 지우기
          </Btn>
          <p className="px-1 pt-2 text-[11.5px] text-white/30 leading-relaxed">
            5분 동안 손대지 않거나, 다른 앱에 30초 넘게 있다 오면 자동으로 잠겨요. 복사한 비밀번호는 30초 뒤 지워요.
            서버로 보내는 데이터는 없어요.
          </p>
        </div>
      </Sheet>

      <Sheet onClose={() => setSheet(null)} open={sheet?.kind === "import"} title="다른 기기 백업 합치기">
        {sheet?.kind === "import" && (
          <ImportPanel
            onOpened={async (_s, incoming) => {
              const r = merge(data, incoming);
              await save(r.data);
              setSheet(null);
              toast(`새로 ${r.added}개 · 고친 것 ${r.updated}개를 합쳤어요`);
            }}
          />
        )}
      </Sheet>

      <Sheet onClose={() => setSheet(null)} open={sheet?.kind === "master"} title="마스터 비밀번호 바꾸기">
        {sheet?.kind === "master" && (
          <ChangeMaster
            data={data}
            onDone={async (key) => {
              keyRef.current = key;
              storeSealed(await seal(data, key));
              setSheet(null);
              toast("바꿨어요 · 예전 백업은 예전 비밀번호로 열려요");
            }}
          />
        )}
      </Sheet>

      <Sheet onClose={() => setSheet(null)} open={sheet?.kind === "wipe"} title="금고 지우기">
        {sheet?.kind === "wipe" && <WipeConfirm onWiped={onWiped} />}
      </Sheet>
    </div>
  );
}

function ChangeMaster({ data: _data, onDone }: { data: VaultData; onDone: (k: Key) => void }) {
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = cur && pw.length >= MIN_MASTER && strength(pw) >= 2 && pw === pw2;
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        setBusy(true);
        setErr("");
        const s = loadSealed();
        if (!s || !(await open(s, cur))) {
          setErr("지금 마스터 비밀번호가 맞지 않아요.");
          setBusy(false);
          return;
        }
        onDone(await deriveKey(pw, newSalt()));
      }}
    >
      <Field autoComplete="current-password" label="지금 마스터 비밀번호" onChange={setCur} type="password" value={cur} />
      <div>
        <Field autoComplete="new-password" label={`새 마스터 비밀번호 (${MIN_MASTER}자 이상)`} onChange={setPw} type="password" value={pw} />
        <StrengthBar pw={pw} />
      </div>
      <Field autoComplete="new-password" label="새 비밀번호 한 번 더" onChange={setPw2} type="password" value={pw2} />
      {pw2 && pw !== pw2 && <p className="text-[12.5px] text-[#ff8a94]">두 비밀번호가 달라요.</p>}
      {err && <p className="text-[13px] text-[#ff8a94]">{err}</p>}
      <Btn className="w-full" disabled={!ok || busy} kind="primary" type="submit">
        {busy ? "바꾸는 중…" : "바꾸기"}
      </Btn>
    </form>
  );
}

function WipeConfirm({ onWiped }: { onWiped: () => void }) {
  const [c, setC] = useState("");
  return (
    <div className="space-y-3">
      <p className="text-[13.5px] text-white/60 leading-relaxed">
        이 기기에 있는 금고가 완전히 지워져요. 백업 파일이 없으면 되돌릴 수 없어요. 지우려면 <b className="text-white">삭제</b>라고
        적어주세요.
      </p>
      <Field label="확인" onChange={setC} value={c} />
      <Btn
        className="w-full"
        disabled={c !== "삭제"}
        kind="danger"
        onClick={() => {
          wipe();
          onWiped();
        }}
      >
        금고 지우기
      </Btn>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 앱                                                                  */
/* ------------------------------------------------------------------ */

function App() {
  const [sealed, setSealed] = useState<Sealed | null>(() => loadSealed());
  const [data, setData] = useState<VaultData | null>(null);
  const keyRef = useRef<Key | null>(null);

  const lock = useCallback(() => {
    keyRef.current = null;
    setData(null);
    setSealed(loadSealed());
  }, []);

  // 자동 잠금
  useEffect(() => {
    if (!data) return;
    let last = Date.now();
    let hiddenAt = 0;
    const bump = () => {
      last = Date.now();
    };
    const id = setInterval(() => {
      if (Date.now() - last > IDLE_LOCK_MS) lock();
    }, 5000);
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > HIDDEN_LOCK_MS) lock();
      else bump();
    };
    const evs = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const e of evs) window.addEventListener(e, bump, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      for (const e of evs) window.removeEventListener(e, bump);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [data, lock]);

  // 다른 탭에서 금고를 바꾸면 이 탭은 잠근다 (덮어쓰기 방지)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "vault.v1") lock();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [lock]);

  const ready = (d: VaultData, k: Key) => {
    keyRef.current = k;
    setData(d);
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {data ? (
          <motion.div animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key="vault">
            <Vault
              data={data}
              keyRef={keyRef}
              onLock={lock}
              onWiped={() => {
                keyRef.current = null;
                setData(null);
                setSealed(null);
              }}
              setData={setData}
            />
          </motion.div>
        ) : sealed ? (
          <motion.div animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key="locked">
            <Locked onOpen={ready} onWiped={() => setSealed(null)} sealed={sealed} />
          </motion.div>
        ) : (
          <motion.div animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={{ opacity: 0 }} key="setup">
            <Setup
              onReady={(d, k) => {
                setSealed(loadSealed());
                ready(d, k);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <Toast />
    </>
  );
}

const root = document.getElementById("app");
if (root) {
  if (!window.crypto?.subtle) {
    root.textContent = "이 브라우저에서는 암호화를 쓸 수 없어요. 최신 Chrome이나 Safari로 열어주세요.";
  } else {
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  }
}
