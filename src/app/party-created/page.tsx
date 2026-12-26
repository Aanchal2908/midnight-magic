
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function PartyCreatedContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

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

  function openHostDashboard() {
    const hostUrl = sessionStorage.getItem(
      "midnight-host-url"
    );

    if (!hostUrl) {
      alert("Host access link not found.");
      return;
    }

    window.location.href = hostUrl;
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

          <button
            className="primary-button create-submit"
            onClick={openHostDashboard}
          >
            👑 Open Host Dashboard
          </button>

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
