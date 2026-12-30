
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function PartyCreatedContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [hostAccessError, setHostAccessError] = useState("");

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;

      if (!code) {
        setHostToken(null);
        setHostAccessError("");
        return;
      }

      try {
        const normalizedCode = code.trim().toUpperCase();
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
            }
          }
        }

        if (token) {
          window.localStorage.setItem(storageKey, token);
          window.localStorage.setItem(
            "mm_last_hosted_party",
            JSON.stringify({ code: normalizedCode, hostToken: token })
          );
        }

        setHostToken(token);
        setHostAccessError(
          token ? "" : "Host access is unavailable in this browser."
        );
      } catch (error) {
        console.error("Unable to read saved host access:", error);
        setHostToken(null);
        setHostAccessError("Host access is unavailable in this browser.");
      }
    });

    return () => {
      active = false;
    };
  }, [code]);

  async function copyCode() {
    if (code) {
      await navigator.clipboard.writeText(code);
      alert("Party code copied!");
    }
  }

  async function copyInviteLink() {
    const inviteUrl = sessionStorage.getItem(
      "midnight-invite-url"
    );

    if (!inviteUrl) {
      alert("Invitation link not found. Please create your party again.");
      return;
    }

    await navigator.clipboard.writeText(inviteUrl);
    alert("Invitation link copied!");
  }

  function shareWhatsApp() {
    const inviteUrl = sessionStorage.getItem(
      "midnight-invite-url"
    );

    if (!inviteUrl) {
      alert("Invitation link not found.");
      return;
    }

    const message = `🎉 You're invited to my New Year party!\n\nJoin my Midnight Magic celebration using this link:\n${inviteUrl}\n\nLet's celebrate together! ✨`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank"
    );
  }

  return (
    <main className="create-page">
      <nav className="navbar">
        <a href="/" className="logo">
          <span>✦</span> MIDNIGHT MAGIC
        </a>
      </nav>

      <section className="create-container">
        <div className="section-eyebrow">
          ✧ YOUR CELEBRATION IS READY ✧
        </div>

        <h1>
          Party <span>created!</span>
        </h1>

        <p className="create-description">
          Your Midnight Magic celebration is ready.
          Invite your friends to join the celebration!
        </p>

        <div className="create-form">
          <label>Your Party Code</label>

          <h2
            style={{
              textAlign: "center",
              letterSpacing: "6px",
              fontSize: "32px",
            }}
          >
            {code || "Unavailable"}
          </h2>

          <button
            className="primary-button create-submit"
            onClick={copyCode}
            disabled={!code}
          >
            📋 Copy Party Code
          </button>

          <button
            className="primary-button create-submit"
            onClick={copyInviteLink}
          >
            🔗 Copy Invitation Link
          </button>

          <button
            className="primary-button create-submit"
            onClick={shareWhatsApp}
          >
            💬 Share on WhatsApp
          </button>

          {hostToken && code ? (
            <Link
              className="primary-button create-submit"
              href={`/party/${encodeURIComponent(code)}?token=${encodeURIComponent(hostToken)}`}
            >
              Go to Host Dashboard
            </Link>
          ) : (
            <button
              className="primary-button create-submit"
              disabled
              type="button"
            >
              Go to Host Dashboard
            </button>
          )}
          {hostAccessError && (
            <p className="form-error" role="alert">{hostAccessError}</p>
          )}

          <a
            href="/"
            className="nav-button"
            style={{
              display: "block",
              textAlign: "center",
              marginTop: "25px",
            }}
          >
            ← Back to Home
          </a>
        </div>
      </section>
    </main>
  );
}

export default function PartyCreated() {
  return (
    <Suspense fallback={<main className="create-page" />}>
      <PartyCreatedContent />
    </Suspense>
  );
}
