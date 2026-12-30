
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getPartyTheme } from "@/lib/themes";

const themes = [
  { id: "golden-night", name: "Golden Night", emoji: "✨" },
  { id: "midnight-blue", name: "Midnight Blue", emoji: "🌌" },
  { id: "rose-gold", name: "Rose Gold", emoji: "🌹" },
  { id: "disco-night", name: "Disco Night", emoji: "🪩" },
];

export default function CreateParty() {
  const router = useRouter();

  const [partyName, setPartyName] = useState("");
  const [hostName, setHostName] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState("golden-night");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createParty() {
    if (!partyName.trim() || !hostName.trim()) {
      setError("Please enter your party name and host name.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/parties", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          partyName,
          hostName,
          description,
          theme,
        }),
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Invalid server response. HTTP Status: ${response.status}. Check terminal.`
        );
      }

      if (!response.ok) {
        throw new Error(result.error || "Party creation failed.");
      }

      const responseCode =
        typeof result.code === "string"
          ? result.code
          : result.party?.party_code;
      const code =
        typeof responseCode === "string" ? responseCode.trim().toUpperCase() : "";
      const responseHostToken =
        typeof result.hostToken === "string" ? result.hostToken : "";
      const hostUrl =
        typeof result.hostAccessUrl === "string"
          ? result.hostAccessUrl
          : "";
      let hostToken = responseHostToken;
      if (!hostToken && hostUrl) {
        const hostUrlParams = new URL(
          hostUrl,
          window.location.origin
        ).searchParams;
        hostToken =
          hostUrlParams.get("host") || hostUrlParams.get("token") || "";
      }

      if (!code || !hostToken) {
        throw new Error("Party response is missing host access details.");
      }

      const inviteUrl =
        typeof result.inviteUrl === "string"
          ? result.inviteUrl
          : `${window.location.origin}/party/${encodeURIComponent(code)}`;
      const hostAccessUrl =
        hostUrl ||
        `${window.location.origin}/party/${encodeURIComponent(code)}?host=${encodeURIComponent(hostToken)}`;

      localStorage.setItem(
        `mm_host_token_${code}`,
        hostToken
      );
      localStorage.setItem(
        "mm_last_hosted_party",
        JSON.stringify({ code, hostToken })
      );

      // Save private host access link
      sessionStorage.setItem(
        "midnight-host-url",
        hostAccessUrl
      );

      // Save guest invitation link
      sessionStorage.setItem(
        "midnight-invite-url",
        inviteUrl
      );

      // Redirect to success page
      router.push(
        `/party-created?code=${encodeURIComponent(code)}`
      );

    } catch (err) {
      console.error("Create party error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="create-page">
      <nav className="navbar">
        <a href="/" className="logo">
          <span>✦</span> MIDNIGHT MAGIC
        </a>

        <a href="/" className="nav-button">
          ← Home
        </a>
      </nav>

      <section className="create-container">
        <div className="section-eyebrow">
          ✧ LET THE CELEBRATION BEGIN ✧
        </div>

        <h1>
          Create your <span>own magic.</span>
        </h1>

        <p className="create-description">
          Your celebration, your people, your memories.
          Let's make this New Year unforgettable.
        </p>

        <div className="create-form">
          <label>What should we call your party?</label>

          <input
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
            placeholder="e.g. Midnight Memories 2027"
            maxLength={60}
          />

          <label>Who is hosting this celebration?</label>

          <input
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder="Enter your name"
            maxLength={40}
          />

          <label>A little description (optional)</label>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell your guests what makes this party special..."
            maxLength={300}
            rows={3}
          />

          <label>Choose your party atmosphere</label>

          <div className="theme-options">
            {themes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTheme(item.id)}
                className={`theme-option ${
                  theme === item.id ? "selected" : ""
                }`}
                style={{
                  "--theme-color": getPartyTheme(item.id).accent,
                } as React.CSSProperties}
              >
                <span>{item.emoji}</span>
                {item.name}
                {theme === item.id && <span>✓</span>}
              </button>
            ))}
          </div>

          <div className="unlock-info">
            <span>🎁</span>
            Your guests can prepare their gifts now.
            They unlock on January 1, 2027.
          </div>

          {error && (
            <p className="form-error">{error}</p>
          )}

          <button
            className="primary-button create-submit"
            onClick={createParty}
            disabled={loading}
          >
            {loading
              ? "Creating your party..."
              : "Create My Party ↗"}
          </button>
        </div>
      </section>
    </main>
  );
}
