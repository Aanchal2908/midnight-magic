"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { getGiftTheme, getPartyTheme } from "@/lib/themes";
import "./party.css";

interface Party {
  id: string;
  party_code: string;
  party_name: string;
  host_name?: string | null;
  theme: string;
  description?: string | null;
  unlock_at: string;
}

type PartyItem = Record<string, unknown>;

interface PartyResponse {
  party: Party;
  isHost: boolean;
  isUnlocked?: boolean;
  guests?: PartyItem[];
  gifts?: PartyItem[];
  letters?: PartyItem[];
  guestCount?: number;
  giftCount?: number;
  letterCount?: number;
  error?: string;
}

type Section = "guests" | "gifts" | "letters";
type RevealState = { kind: "gift" | "letter"; item: PartyItem };

interface GuestSession {
  guestId: string;
  guestName: string;
  guestToken: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGuestSession(value: unknown): value is GuestSession {
  return (
    isRecord(value) &&
    typeof value.guestId === "string" &&
    value.guestId.length > 0 &&
    typeof value.guestName === "string" &&
    value.guestName.trim().length > 0 &&
    typeof value.guestToken === "string" &&
    value.guestToken.length > 0
  );
}

async function postGuestRequest(
  path: string,
  body: Record<string, string>
): Promise<Record<string, unknown>> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!isRecord(result)) {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      typeof result.error === "string"
        ? result.error
        : "Unable to submit your request. Please try again."
    );
  }

  return result;
}

function PageLoading() {
  return (
    <main className="party-page">
      <div className="party-loading" role="status" aria-live="polite">
        <span className="party-spinner" aria-hidden="true" />
        <p>Opening your celebration...</p>
      </div>
    </main>
  );
}

function getValue(item: PartyItem, ...keys: string[]) {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return "";
}

function Countdown({
  unlockAt,
  now,
  isUnlocked,
}: {
  unlockAt: string;
  now: number;
  isUnlocked: boolean;
}) {
  if (isUnlocked) {
    return <span className="unlock-badge">Midnight Unlocked!</span>;
  }

  const target = new Date(unlockAt).getTime();
  if (Number.isNaN(target)) {
    return <p className="countdown-unavailable">Unlock time unavailable</p>;
  }

  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  const values = [
    { value: Math.floor(remaining / 86400), label: "DAYS" },
    { value: Math.floor((remaining % 86400) / 3600), label: "HOURS" },
    { value: Math.floor((remaining % 3600) / 60), label: "MINUTES" },
    { value: remaining % 60, label: "SECONDS" },
  ];

  return (
    <div className="party-countdown" aria-label="Time until midnight unlock">
      {values.map(({ value, label }) => (
        <div className="countdown-unit" key={label}>
          <strong>{String(value).padStart(2, "0")}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </svg>
  );
}

function GiftBoxIllustration({ locked }: { locked: boolean }) {
  return (
    <span className="gift-card-illustration" aria-hidden="true">
      <span className="gift-card-bow"><i /></span>
      <span className="gift-card-lid" />
      <span className="gift-card-body"><span className="gift-card-cross" /></span>
      {locked && <span className="sealed-card-lock"><LockIcon /></span>}
    </span>
  );
}

function EnvelopeIllustration({ locked }: { locked: boolean }) {
  return (
    <span className="envelope-card-illustration" aria-hidden="true">
      <span className="envelope-card-flap" />
      <span className="envelope-card-wax">✦</span>
      {locked && <span className="sealed-card-lock"><LockIcon /></span>}
    </span>
  );
}

function GiftCard({
  item,
  unlocked,
  onOpen,
}: {
  item: PartyItem;
  unlocked: boolean;
  onOpen: () => void;
}) {
  const giftType = unlocked ? getValue(item, "gift_type") : "";
  const giftTheme = getGiftTheme(giftType);
  const sender = getValue(item, "sender_name", "sender") || "A guest";
  const recipient = getValue(item, "recipient_name", "recipient");
  const title = unlocked
    ? getValue(item, "gift_name", "title") || "A thoughtful gift"
    : "A gift for midnight";

  return (
    <button
      className="gift-reveal-card"
      type="button"
      disabled={!unlocked}
      onClick={onOpen}
      style={unlocked ? giftTheme.style : undefined}
      aria-label={`${unlocked ? "Open" : "Locked"} gift from ${sender}${recipient ? ` for ${recipient}` : ""}`}
    >
      <GiftBoxIllustration locked={!unlocked} />
      <span className="reveal-card-details">
        <span className="reveal-card-tag">{unlocked ? giftTheme.label : "Sealed gift"}</span>
        <strong>{title}</strong>
        <span className="reveal-card-meta">
          From {sender}{recipient ? ` · To ${recipient}` : ""}
        </span>
      </span>
    </button>
  );
}

function LetterCard({
  item,
  unlocked,
  themeLabel,
  onOpen,
}: {
  item: PartyItem;
  unlocked: boolean;
  themeLabel: string;
  onOpen: () => void;
}) {
  const sender = getValue(item, "sender_name", "sender") || "A guest";
  const recipient = getValue(item, "recipient_name", "recipient");

  return (
    <button
      className="letter-reveal-card"
      type="button"
      disabled={!unlocked}
      onClick={onOpen}
      aria-label={`${unlocked ? "Open" : "Locked"} letter from ${sender}${recipient ? ` for ${recipient}` : ""}`}
    >
      <EnvelopeIllustration locked={!unlocked} />
      <span className="reveal-card-details">
        <span className="reveal-card-tag">{unlocked ? themeLabel : "Sealed letter"}</span>
        <strong>{unlocked ? `A letter${recipient ? ` for ${recipient}` : ""}` : "A letter for midnight"}</strong>
        <span className="reveal-card-meta">
          From {sender}{recipient ? ` · To ${recipient}` : ""}
        </span>
      </span>
    </button>
  );
}

function SubmissionConfirmation({
  hostName,
  item,
}: {
  hostName?: string | null;
  item: "gift" | "letter";
}) {
  const name = hostName?.trim();

  return (
    <div className="guest-form-confirmation" role="status" aria-live="polite">
      <strong>
        {name ? `Happy New Year, ${name}! ✨` : "Happy New Year! ✨"}
      </strong>
      <p>Your {item} is sealed until midnight.</p>
    </div>
  );
}

function GuestEntry({
  party,
  code,
  now,
  savedHostToken,
}: {
  party: Party;
  code: string;
  now: number;
  savedHostToken: string | null;
}) {
  const partyTheme = getPartyTheme(party.theme);
  const storageKey = `midnight-guest-${party.party_code}`;
  const [session, setSession] = useState<GuestSession | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinPending, setJoinPending] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [activeTab, setActiveTab] = useState<"gift" | "letter">("gift");
  const [recipientName, setRecipientName] = useState("");
  const [giftType, setGiftType] = useState("golden-box");
  const giftTheme = getGiftTheme(giftType);
  const [giftMessage, setGiftMessage] = useState("");
  const [giftPending, setGiftPending] = useState(false);
  const [giftError, setGiftError] = useState("");
  const [giftConfirmation, setGiftConfirmation] = useState(false);
  const [letterRecipient, setLetterRecipient] = useState("");
  const [letterMessage, setLetterMessage] = useState("");
  const [letterPending, setLetterPending] = useState(false);
  const [letterError, setLetterError] = useState("");
  const [letterConfirmation, setLetterConfirmation] = useState(false);
  const unlocked = new Date(party.unlock_at).getTime() <= now;

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;

      try {
        const storedSession = window.localStorage.getItem(storageKey);
        if (storedSession) {
          const parsed: unknown = JSON.parse(storedSession);
          if (isGuestSession(parsed)) {
            setSession(parsed);
          }
        }
      } catch {
        setStorageWarning(
          "We couldn't read your saved guest session. You can still join this celebration."
        );
      }

      setSessionLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [storageKey]);

  async function joinCelebration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setJoinError("");
    setJoinPending(true);

    try {
      const result = await postGuestRequest(
        `/api/parties/${encodeURIComponent(code)}/join`,
        { guestName: joinName.trim() }
      );
      const guest = result.guest;

      if (
        !isRecord(guest) ||
        typeof guest.id !== "string" ||
        typeof guest.guest_name !== "string" ||
        typeof result.guestToken !== "string"
      ) {
        throw new Error("The server returned incomplete guest details.");
      }

      const guestSession: GuestSession = {
        guestId: guest.id,
        guestName: guest.guest_name,
        guestToken: result.guestToken,
      };

      setSession(guestSession);
      setJoinName("");
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(guestSession));
        setStorageWarning("");
      } catch {
        setStorageWarning(
          "You're in, but this browser couldn't save your guest session. Keep this tab open to continue."
        );
      }
    } catch (error) {
      setJoinError(
        error instanceof Error ? error.message : "Unable to join this party."
      );
    } finally {
      setJoinPending(false);
    }
  }

  async function sendGift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    setGiftError("");
    setGiftConfirmation(false);
    setGiftPending(true);

    try {
      await postGuestRequest(`/api/parties/${encodeURIComponent(code)}/gifts`, {
        guestToken: session.guestToken,
        recipientName: recipientName.trim(),
        giftType,
        giftMessage: giftMessage.trim(),
      });
      setGiftConfirmation(true);
      setGiftMessage("");
    } catch (error) {
      setGiftError(
        error instanceof Error ? error.message : "Unable to send your gift."
      );
    } finally {
      setGiftPending(false);
    }
  }

  async function sendLetter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;

    setLetterError("");
    setLetterConfirmation(false);
    setLetterPending(true);

    try {
      await postGuestRequest(`/api/parties/${encodeURIComponent(code)}/letters`, {
        guestToken: session.guestToken,
        recipientName: letterRecipient.trim(),
        message: letterMessage.trim(),
      });
      setLetterConfirmation(true);
      setLetterMessage("");
    } catch (error) {
      setLetterError(
        error instanceof Error ? error.message : "Unable to write your letter."
      );
    } finally {
      setLetterPending(false);
    }
  }

  return (
    <main className="party-page" style={partyTheme.style}>
      <header className="navbar party-navbar">
        <Link className="logo" href="/">
          <span aria-hidden="true">✦</span> MIDNIGHT MAGIC
        </Link>
        <span className="party-nav-label">GUEST INVITATION</span>
      </header>
      <section className="guest-entry">
        <div className="guest-entry-content">
          {savedHostToken && (
            <aside className="guest-owner-access">
              <span>Hosting this celebration?</span>
              <Link
                className="party-button party-button-primary"
                href={`/party/${encodeURIComponent(code.toUpperCase())}?token=${encodeURIComponent(savedHostToken)}`}
              >
                Open Host Dashboard
              </Link>
            </aside>
          )}
          <div className="guest-entry-vibe">
            <span className="party-kicker">YOU’RE INVITED</span>
            <span className="theme-badge guest-theme-badge">{partyTheme.label}</span>
          </div>
          <h1>
            {party.party_name}
            <span className="guest-title-accent"> awaits.</span>
          </h1>
          <p className="guest-host">
            Hosted by <strong>{party.host_name}</strong>
          </p>
          {party.description && (
            <p className="guest-description">{party.description}</p>
          )}
          <div className="guest-countdown-panel">
            <span className="party-kicker">THE CELEBRATION UNLOCKS IN</span>
            <Countdown
              unlockAt={party.unlock_at}
              now={now}
              isUnlocked={unlocked}
            />
          </div>

          {!sessionLoaded ? (
            <div className="guest-session-loading" role="status" aria-live="polite">
              Checking your guest session...
            </div>
          ) : session ? (
            <div className="guest-contribution">
              <div className="guest-welcome">
                <span className="guest-coming-mark" aria-hidden="true">✧</span>
                <h2>Welcome, {session.guestName}</h2>
                <p>You’re part of the celebration. No account needed.</p>
              </div>

              {storageWarning && (
                <p className="guest-form-error" role="alert">{storageWarning}</p>
              )}

              <div className="guest-tabs" role="tablist" aria-label="Guest actions">
                <button
                  className={`guest-tab${activeTab === "gift" ? " is-active" : ""}`}
                  id="guest-tab-gift"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "gift"}
                  aria-controls="guest-action-panel"
                  onClick={() => setActiveTab("gift")}
                >
                  Send a Gift
                </button>
                <button
                  className={`guest-tab${activeTab === "letter" ? " is-active" : ""}`}
                  id="guest-tab-letter"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "letter"}
                  aria-controls="guest-action-panel"
                  onClick={() => setActiveTab("letter")}
                >
                  Write a Letter
                </button>
              </div>

              <div
                className="guest-action-panel"
                id="guest-action-panel"
                role="tabpanel"
                aria-labelledby={`guest-tab-${activeTab}`}
              >
                {activeTab === "gift" ? (
                  <form className="guest-form" onSubmit={sendGift}>
                    <label className="guest-field">
                      Recipient name
                      <input
                        maxLength={40}
                        onChange={(event) => setRecipientName(event.target.value)}
                        placeholder="Who is this gift for?"
                        required
                        value={recipientName}
                      />
                    </label>
                    <label className="guest-field">
                      Choose a gift box
                      <select
                        onChange={(event) => setGiftType(event.target.value)}
                        value={giftType}
                      >
                        <option value="golden-box">Golden Night</option>
                        <option value="rose-gold-box">Rose Gold</option>
                        <option value="midnight-blue-box">Midnight Blue</option>
                        <option value="surprise-box">Surprise Box</option>
                      </select>
                    </label>
                    <div className="gift-preview-card" style={giftTheme.style} aria-hidden="true">
                      <span className="gift-box-icon">
                        <span className="gift-preview-bow"><i /></span>
                      </span>
                      <span className="gift-preview-copy">
                        <span>SEALED GIFT</span>
                        <strong>{giftTheme.label}</strong>
                      </span>
                    </div>
                    <label className="guest-field">
                      A little note <span>Optional</span>
                      <textarea
                        maxLength={300}
                        onChange={(event) => setGiftMessage(event.target.value)}
                        placeholder="Add a few kind words..."
                        rows={3}
                        value={giftMessage}
                      />
                      <span className="guest-character-count">
                        {giftMessage.length}/300
                      </span>
                    </label>
                    {giftError && <p className="guest-form-error" role="alert">{giftError}</p>}
                    {giftConfirmation && (
                      <SubmissionConfirmation hostName={party.host_name} item="gift" />
                    )}
                    <button
                      className="party-button party-button-primary guest-submit"
                      disabled={giftPending}
                      type="submit"
                    >
                      {giftPending ? "Preparing your gift..." : "Seal this gift"}
                    </button>
                  </form>
                ) : (
                  <form className="guest-form" onSubmit={sendLetter}>
                    <div
                      className={`letter-envelope-card${letterConfirmation ? " is-sent" : ""}`}
                      aria-hidden="true"
                    >
                      <span className="letter-envelope">
                        <span className="letter-wax-seal">✦</span>
                      </span>
                      <span className="letter-preview-copy">
                        <span>SEALED WITH A NOTE</span>
                        <strong>For someone special</strong>
                      </span>
                    </div>
                    <label className="guest-field">
                      Recipient name
                      <input
                        maxLength={40}
                        onChange={(event) => setLetterRecipient(event.target.value)}
                        placeholder="Who is this letter for?"
                        required
                        value={letterRecipient}
                      />
                    </label>
                    <label className="guest-field">
                      Your personal letter
                      <textarea
                        maxLength={1000}
                        onChange={(event) => setLetterMessage(event.target.value)}
                        placeholder="Write something from the heart..."
                        required
                        rows={6}
                        value={letterMessage}
                      />
                      <span className="guest-character-count">
                        {letterMessage.length}/1000
                      </span>
                    </label>
                    {letterError && <p className="guest-form-error" role="alert">{letterError}</p>}
                    {letterConfirmation && (
                      <SubmissionConfirmation hostName={party.host_name} item="letter" />
                    )}
                    <button
                      className="party-button party-button-primary guest-submit"
                      disabled={letterPending}
                      type="submit"
                    >
                      {letterPending ? "Sealing your letter..." : "Seal this letter"}
                    </button>
                  </form>
                )}
              </div>

              <p className="guest-sealed-note">
                <span aria-hidden="true">✧</span>
                {unlocked
                  ? "Midnight has arrived—your gifts and letters are now unlocked."
                  : "All gifts and letters stay sealed until midnight."}
              </p>
            </div>
          ) : (
            <div className="guest-join-card">
              <span className="guest-coming-mark" aria-hidden="true">✧</span>
              <h2>Join the Celebration</h2>
              <p>No account needed. Just choose a name your friends will recognize.</p>
              <form className="guest-form" onSubmit={joinCelebration}>
                <label className="guest-field">
                  Your display name
                  <input
                    autoComplete="name"
                    maxLength={40}
                    onChange={(event) => setJoinName(event.target.value)}
                    placeholder="Enter your name"
                    required
                    value={joinName}
                  />
                </label>
                {joinError && <p className="guest-form-error" role="alert">{joinError}</p>}
                <button
                  className="party-button party-button-primary guest-submit"
                  disabled={joinPending}
                  type="submit"
                >
                  {joinPending ? "Joining..." : "Join the Celebration"}
                </button>
              </form>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function PartyPageContent() {
  const { code } = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const host = searchParams.get("token") || searchParams.get("host");

  return (
    <PartyDashboard
      key={JSON.stringify([code, host])}
      code={code}
      host={host}
    />
  );
}

function PartyDashboard({ code, host }: { code: string; host: string | null }) {
  const [data, setData] = useState<PartyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [savedHostToken, setSavedHostToken] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<Section>("guests");
  const [selectedReveal, setSelectedReveal] = useState<RevealState | null>(null);
  const [shareNotice, setShareNotice] = useState("");
  const [shareError, setShareError] = useState("");
  const unlockRefreshStarted = useRef(false);
  const revealDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;

      try {
        const normalizedCode = code.toUpperCase();
        const storageKey = `mm_host_token_${normalizedCode}`;
        let token = window.localStorage.getItem(storageKey);

        if (!token) {
          const lastHostedParty = window.localStorage.getItem(
            "mm_last_hosted_party"
          );
          if (lastHostedParty) {
            const parsed: unknown = JSON.parse(lastHostedParty);
            if (
              typeof parsed === "object" &&
              parsed !== null &&
              "code" in parsed &&
              typeof parsed.code === "string" &&
              "hostToken" in parsed &&
              typeof parsed.hostToken === "string" &&
              parsed.code.trim().toUpperCase() === normalizedCode
            ) {
              token = parsed.hostToken;
              window.localStorage.setItem(storageKey, token);
            }
          }
        }

        setSavedHostToken(token);
      } catch (storageError) {
        console.error("Unable to read saved host access:", storageError);
        setSavedHostToken(null);
      }
    });

    return () => {
      active = false;
    };
  }, [code]);

  const loadParty = useCallback(
    async (signal?: AbortSignal) => {
      try {
        let response = await fetch(
          `/api/parties/${encodeURIComponent(code)}?host=${encodeURIComponent(host || "")}`,
          { signal, cache: "no-store" }
        );

        if (response.status === 403 && host) {
          response = await fetch(
            `/api/parties/${encodeURIComponent(code)}`,
            { signal, cache: "no-store" }
          );
        }

        if (response.status === 404) {
          setErrorStatus(404);
          setError("We couldn't find a party with that code.");
          return;
        }

        if (response.status === 403) {
          setErrorStatus(403);
          setError("That host access link is invalid. Check the link and try again.");
          return;
        }

        const result = (await response.json()) as PartyResponse;
        if (!response.ok) {
          setErrorStatus(response.status);
          setError(result.error || "We couldn't load this party. Please try again.");
          return;
        }

        setData(result);
        setErrorStatus(null);
        setError("");
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") {
          return;
        }
        setErrorStatus(null);
        setError("We couldn't connect to the party. Check your connection and try again.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [code, host]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => loadParty(controller.signal));
    return () => controller.abort();
  }, [loadParty]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (
      !data?.isHost ||
      data.isUnlocked ||
      unlockRefreshStarted.current ||
      new Date(data.party.unlock_at).getTime() > now
    ) {
      return;
    }

    unlockRefreshStarted.current = true;
    void loadParty();
  }, [data, loadParty, now]);

  useEffect(() => {
    const dialog = revealDialog.current;
    if (selectedReveal && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [selectedReveal]);

  async function copyToClipboard(value: string, successMessage: string) {
    setShareNotice("");
    setShareError("");
    try {
      await navigator.clipboard.writeText(value);
      setShareNotice(successMessage);
    } catch {
      setShareError("Clipboard access failed. Please copy the link manually.");
    }
  }

  if (loading) return <PageLoading />;

  if (error || !data?.party) {
    return (
      <main className="party-page">
        <header className="navbar party-navbar">
          <Link className="logo" href="/">
            <span aria-hidden="true">✦</span> MIDNIGHT MAGIC
          </Link>
        </header>
        <section className="party-message-card">
          <span className="party-kicker">A LITTLE MIDNIGHT MAGIC</span>
          <h1>
            {errorStatus === 403
              ? "Host link not valid"
              : errorStatus === 404
                ? "Party not found"
                : "Party unavailable"}
          </h1>
          <p role="alert">{error || "This party link is unavailable."}</p>
          <Link className="party-button party-button-primary" href="/">
            Return home
          </Link>
        </section>
      </main>
    );
  }

  const { party } = data;
  const isHost = data.isHost === true;
  const guests = data.guests ?? [];
  const gifts = data.gifts ?? [];
  const letters = data.letters ?? [];
  const invitePath = `/party/${encodeURIComponent(party.party_code)}`;

  function shareOnWhatsApp() {
    const inviteUrl = `${window.location.origin}${invitePath}`;
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(
      `You're invited to ${party.party_name}! Join the celebration: ${inviteUrl}`
    )}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  const partyTheme = getPartyTheme(party.theme);

  if (!isHost) {
    return (
      <GuestEntry
        party={party}
        code={code}
        now={now}
        savedHostToken={savedHostToken}
      />
    );
  }

  const sections: Record<Section, { label: string; items: PartyItem[]; count: number }> = {
    guests: {
      label: "Guests",
      items: guests,
      count: data.guestCount ?? guests.length,
    },
    gifts: {
      label: "Gifts",
      items: gifts,
      count: data.giftCount ?? gifts.length,
    },
    letters: {
      label: "Letters",
      items: letters,
      count: data.letterCount ?? letters.length,
    },
  };
  const selectedSection = sections[activeSection];
  const isUnlocked = data.isUnlocked === true;
  const revealItem = selectedReveal?.item;
  const revealIsGift = selectedReveal?.kind === "gift";
  const revealGiftTheme = getGiftTheme(
    revealItem ? getValue(revealItem, "gift_type") : ""
  );
  const revealSender = revealItem
    ? getValue(revealItem, "sender_name", "sender") || "A guest"
    : "";
  const revealRecipient = revealItem
    ? getValue(revealItem, "recipient_name", "recipient")
    : "";
  const revealTitle = revealItem
    ? revealIsGift
      ? getValue(revealItem, "gift_name", "title") || "A thoughtful gift"
      : `A letter${revealRecipient ? ` for ${revealRecipient}` : ""}`
    : "";
  const revealMessage = revealItem
    ? getValue(revealItem, revealIsGift ? "gift_message" : "message")
    : "";

  return (
    <main className="party-page" style={partyTheme.style}>
      <header className="navbar party-navbar">
        <Link className="logo" href="/">
          <span aria-hidden="true">✦</span> MIDNIGHT MAGIC
        </Link>
        <span className="host-label"><span aria-hidden="true">✧</span> PRIVATE HOST DASHBOARD</span>
      </header>

      <div className="party-dashboard">
        <section className="party-heading">
          <div>
            <span className="party-kicker">YOUR CELEBRATION</span>
            <h1>{party.party_name}</h1>
            {party.description && <p className="party-description">{party.description}</p>}
          </div>
          <span className="theme-badge">{partyTheme.label}</span>
        </section>

        <section className="party-details-strip" aria-label="Party details">
          <div>
            <span>PARTY CODE</span>
            <strong>{party.party_code}</strong>
          </div>
          <div>
            <span>HOST</span>
            <strong>{party.host_name}</strong>
          </div>
          <div>
            <span>THEME</span>
            <strong>{partyTheme.label}</strong>
          </div>
        </section>

        <section className="unlock-panel">
          <div className="unlock-copy">
            <span className="party-kicker">A MOMENT WORTH WAITING FOR</span>
            <h2>{isUnlocked ? "The magic is here." : "Until the clock strikes twelve."}</h2>
            <p>
              {isUnlocked
                ? "Your celebration is unlocked. Enjoy every surprise."
                : `Unlocks ${new Date(party.unlock_at).toLocaleString(undefined, {
                    dateStyle: "long",
                    timeStyle: "short",
                  })}`}
            </p>
          </div>
          <Countdown unlockAt={party.unlock_at} now={now} isUnlocked={isUnlocked} />
        </section>

        <section className="share-section">
          <div className="section-heading">
            <div>
              <span className="party-kicker">SPREAD THE WORD</span>
              <h2>Quick share</h2>
            </div>
            <p>Your private host link stays yours. Share only the guest invite.</p>
          </div>
          <div className="share-actions">
            <button
              className="party-button party-button-secondary"
              onClick={() => void copyToClipboard(party.party_code, "Party code copied.")}
            >
              Copy party code
            </button>
            <button
              className="party-button party-button-secondary"
              onClick={() =>
                void copyToClipboard(
                  `${window.location.origin}${invitePath}`,
                  "Guest invite link copied."
                )
              }
            >
              Copy guest invite link
            </button>
            <button
              className="party-button party-button-primary"
              onClick={shareOnWhatsApp}
            >
              Share on WhatsApp <span aria-hidden="true">↗</span>
            </button>
          </div>
          {shareNotice && <p className="share-notice" role="status">{shareNotice}</p>}
          {shareError && <p className="share-error" role="alert">{shareError}</p>}
        </section>

        <section className="party-stats" aria-label="Party totals">
          <article className="party-stat">
            <span className="stat-label">TOTAL GUESTS</span>
            <strong>{data.guestCount ?? guests.length}</strong>
            <span className="stat-caption">people on the list</span>
          </article>
          <article className="party-stat">
            <span className="stat-label">GIFTS PREPARED</span>
            <strong>{data.giftCount ?? gifts.length}</strong>
            <span className="stat-caption">surprises in store</span>
          </article>
          <article className="party-stat">
            <span className="stat-label">LETTERS WRITTEN</span>
            <strong>{data.letterCount ?? letters.length}</strong>
            <span className="stat-caption">notes from the heart</span>
          </article>
        </section>

        <section className="party-lists">
          <div className="section-heading list-heading">
            <div>
              <span className="party-kicker">THE PEOPLE & SURPRISES</span>
              <h2>Celebration details</h2>
            </div>
            {!isUnlocked && <span className="locked-badge">Locked until midnight</span>}
          </div>

          <div className="party-tabs" role="tablist" aria-label="Party lists">
            {(Object.keys(sections) as Section[]).map((section) => (
              <button
                className={`party-tab${activeSection === section ? " is-active" : ""}`}
                id={`tab-${section}`}
                key={section}
                type="button"
                role="tab"
                aria-selected={activeSection === section}
                aria-controls="party-list-panel"
                onClick={() => setActiveSection(section)}
              >
                {sections[section].label}
                <span>{sections[section].count}</span>
              </button>
            ))}
          </div>

          <div
            className="party-list-panel"
            id="party-list-panel"
            role="tabpanel"
            aria-labelledby={`tab-${activeSection}`}
          >
            {selectedSection.items.length === 0 ? (
              <div className="party-empty">
                <span aria-hidden="true">✧</span>
                <p>No {selectedSection.label.toLowerCase()} yet.</p>
              </div>
            ) : activeSection === "guests" ? (
              <ul className="party-item-list">
                {selectedSection.items.map((item, index) => {
                  const key =
                    getValue(item, "id") || `${activeSection}-${index}`;
                  const guestName = getValue(
                    item,
                    "guest_name",
                    "name",
                    "sender_name"
                  );

                  return (
                    <li className="party-item" key={key}>
                      <div className="party-item-mark" aria-hidden="true">G</div>
                      <div className="party-item-content">
                        <strong>{guestName || `Guest ${index + 1}`}</strong>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="party-reveal-grid">
                {selectedSection.items.map((item, index) => {
                  const key = getValue(item, "id") || `${activeSection}-${index}`;
                  const openReveal = () =>
                    setSelectedReveal({
                      kind: activeSection === "gifts" ? "gift" : "letter",
                      item,
                    });

                  return activeSection === "gifts" ? (
                    <GiftCard
                      item={item}
                      key={key}
                      onOpen={openReveal}
                      unlocked={isUnlocked}
                    />
                  ) : (
                    <LetterCard
                      item={item}
                      key={key}
                      onOpen={openReveal}
                      themeLabel={partyTheme.label}
                      unlocked={isUnlocked}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>
        <footer className="party-footer">MADE FOR MOMENTS THAT MATTER <span aria-hidden="true">✦</span></footer>
      </div>
      {selectedReveal && (
        <dialog
          className="party-reveal-dialog"
          ref={revealDialog}
          aria-labelledby="party-reveal-title"
          aria-describedby="party-reveal-message"
          onClose={() => setSelectedReveal(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              event.currentTarget.close();
            }
          }}
        >
          <article
            className="party-reveal-content"
            style={revealIsGift ? revealGiftTheme.style : undefined}
          >
            <button
              className="party-reveal-close"
              type="button"
              aria-label="Close reveal"
              onClick={() => revealDialog.current?.close()}
            >
              ×
            </button>
            <span className="party-reveal-kicker">
              {revealIsGift ? "A GIFT FROM THE HEART" : "A LETTER FROM THE HEART"}
            </span>
            <div className="party-reveal-art" aria-hidden="true">
              {revealIsGift ? (
                <GiftBoxIllustration locked={false} />
              ) : (
                <EnvelopeIllustration locked={false} />
              )}
            </div>
            <span className="theme-badge party-reveal-badge">
              {revealIsGift ? revealGiftTheme.label : partyTheme.label}
            </span>
            <h2 id="party-reveal-title">{revealTitle}</h2>
            <p className="party-reveal-meta">
              From {revealSender}{revealRecipient ? ` · To ${revealRecipient}` : ""}
            </p>
            <p className="party-reveal-message" id="party-reveal-message">
              {revealMessage || "No note was included with this surprise."}
            </p>
          </article>
        </dialog>
      )}
    </main>
  );
}

export default function PartyPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PartyPageContent />
    </Suspense>
  );
}
