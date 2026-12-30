
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface HostedParty {
  code: string;
  hostToken: string;
}

function isHostedParty(value: unknown): value is HostedParty {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string" &&
    value.code.trim().length > 0 &&
    "hostToken" in value &&
    typeof value.hostToken === "string" &&
    value.hostToken.length > 0
  );
}

export default function Home() {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const [partyCode, setPartyCode] = useState("");
  const [partyCodeError, setPartyCodeError] = useState("");
  const [hostedParty, setHostedParty] = useState<HostedParty | null>(null);
  const [hostLoginOpen, setHostLoginOpen] = useState(false);
  const [hostLoginCode, setHostLoginCode] = useState("");
  const [hostLoginToken, setHostLoginToken] = useState("");
  const [hostLoginError, setHostLoginError] = useState("");

  useEffect(() => {
    let active = true;

    function readHostedParty() {
      try {
        const storedParty = window.localStorage.getItem(
          "mm_last_hosted_party"
        );
        if (!storedParty) {
          setHostedParty(null);
          return;
        }

        const parsed: unknown = JSON.parse(storedParty);
        if (!isHostedParty(parsed)) {
          setHostedParty(null);
          return;
        }

        setHostedParty({
          code: parsed.code.trim().toUpperCase(),
          hostToken: parsed.hostToken,
        });
      } catch (error) {
        console.error("Unable to read the last hosted party:", error);
        setHostedParty(null);
      }
    }

    void Promise.resolve().then(() => {
      if (active) readHostedParty();
    });
    window.addEventListener("storage", readHostedParty);
    window.addEventListener("focus", readHostedParty);

    return () => {
      active = false;
      window.removeEventListener("storage", readHostedParty);
      window.removeEventListener("focus", readHostedParty);
    };
  }, []);

  useEffect(() => {
    const targetDate = new Date(
      "2027-01-01T00:00:00+05:30"
    ).getTime();

    function updateCountdown() {
      const now = Date.now();
      const difference = Math.max(0, targetDate - now);

      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor(
          (difference / (1000 * 60 * 60)) % 24
        ),
        minutes: Math.floor(
          (difference / (1000 * 60)) % 60
        ),
        seconds: Math.floor((difference / 1000) % 60),
      });
    }

    updateCountdown();

    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);
  }, []);

  function joinParty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = partyCode.trim().toUpperCase();

    if (!code) {
      setPartyCodeError("Please enter your party code.");
      return;
    }

    setPartyCodeError("");
    setPartyCode(code);
    router.push(`/party/${encodeURIComponent(code)}`);
  }

  function openHostDashboard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = hostLoginCode.trim().toUpperCase();
    const token = hostLoginToken.trim();

    if (!code || !token) {
      setHostLoginError("Enter both your party code and host token.");
      return;
    }

    setHostLoginError("");
    router.push(
      `/party/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`
    );
  }

  return (
    <main className="home-page">
      <nav className="navbar">
        <Link href="/" className="logo">
          <span>✦</span> MIDNIGHT MAGIC
        </Link>

        <div className="nav-links">
          <a href="#experience">Experience</a>
          <a href="#how-it-works">How it works</a>
          <a href="#gifts">Gifts</a>
        </div>

        <a href="/create" className="nav-button">
          Create Party ↗
        </a>
      </nav>

      <section
        className={`hero${hostLoginOpen && !hostedParty ? " is-host-login-open" : ""}`}
        id="experience"
      >
        <video
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster="/party-poster.jpg"
        >
          <source
            src="/party-background.mp4"
            type="video/mp4"
          />
        </video>

        <div className="hero-overlay"></div>

        <div className="hero-content">
          <div className="section-eyebrow">
            ✧ A NEW YEAR. A NEW KIND OF MAGIC. ✧
          </div>

          <h1>
            Make This New Year
            <br />
            <span>Magical.</span>
          </h1>

          <p>
            Bring your favourite people together, exchange
            heartfelt gifts, and create memories that last
            beyond midnight.
          </p>

          <div className="hero-buttons">
            <a href="/create" className="primary-button">
              Create Your Party ↗
            </a>

            {hostedParty && (
              <Link
                href={`/party/${encodeURIComponent(hostedParty.code)}?token=${encodeURIComponent(hostedParty.hostToken)}`}
                className="primary-button"
              >
                Open Host Dashboard
              </Link>
            )}

            {!hostedParty && (
              <button
                className="secondary-button"
                type="button"
                aria-expanded={hostLoginOpen}
                aria-controls="host-dashboard-form"
                onClick={() => {
                  setHostLoginOpen((open) => !open);
                  setHostLoginError("");
                }}
              >
                {hostLoginOpen ? "Close Host Dashboard" : "Host Dashboard"}
              </button>
            )}

            <a href="#join-party" className="secondary-button">
              Join a Party →
            </a>
          </div>

          {!hostedParty && (
            <form
              className="host-dashboard-form"
              id="host-dashboard-form"
              hidden={!hostLoginOpen}
              onSubmit={openHostDashboard}
            >
              <label>
                Party Code
                <input
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={8}
                  onChange={(event) => {
                    setHostLoginCode(event.target.value);
                    setHostLoginError("");
                  }}
                  placeholder="Enter your party code"
                  required
                  value={hostLoginCode}
                />
              </label>
              <label>
                Host Token
                <input
                  type="password"
                  autoComplete="off"
                  maxLength={128}
                  onChange={(event) => {
                    setHostLoginToken(event.target.value);
                    setHostLoginError("");
                  }}
                  placeholder="Paste your host access token"
                  required
                  value={hostLoginToken}
                />
              </label>
              {hostLoginError && (
                <p className="host-dashboard-error" role="alert">
                  {hostLoginError}
                </p>
              )}
              <button className="primary-button" type="submit">
                Open Host Dashboard
              </button>
            </form>
          )}

          <div className="countdown">
            <div className="countdown-item">
              <strong>{String(timeLeft.days).padStart(2, "0")}</strong>
              <span>DAYS</span>
            </div>

            <div className="countdown-item">
              <strong>
                {String(timeLeft.hours).padStart(2, "0")}
              </strong>
              <span>HOURS</span>
            </div>

            <div className="countdown-item">
              <strong>
                {String(timeLeft.minutes).padStart(2, "0")}
              </strong>
              <span>MINUTES</span>
            </div>

            <div className="countdown-item">
              <strong>
                {String(timeLeft.seconds).padStart(2, "0")}
              </strong>
              <span>SECONDS</span>
            </div>
          </div>
        </div>

        <div className="hero-bottom">
          ✨ THE MAGIC BEGINS AT MIDNIGHT ✨
        </div>
      </section>

      <section className="intro-section">
        <div className="section-eyebrow">
          ✧ MORE THAN JUST A COUNTDOWN ✧
        </div>

        <h2>
          Celebrate together,
          <br />
          <span>even when miles apart.</span>
        </h2>

        <p>
          Midnight Magic brings your people into one special
          New Year celebration. Create your own virtual party,
          invite your friends, and make midnight unforgettable.
        </p>
      </section>

      <section className="features-section" id="how-it-works">
        <div className="section-eyebrow">
          ✧ YOUR NIGHT, YOUR MAGIC ✧
        </div>

        <h2>Everything for a magical night.</h2>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">🎉</div>
            <h3>Your Own Party</h3>
            <p>
              Create a celebration with your own party name,
              host details, description, and atmosphere.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💌</div>
            <h3>Personal Invitations</h3>
            <p>
              Invite your favourite people with a simple party
              link or party code.
            </p>
          </div>

          <div className="feature-card" id="gifts">
            <div className="feature-icon">🎁</div>
            <h3>Midnight Gifts</h3>
            <p>
              Prepare thoughtful gifts and messages for your
              loved ones to open when the New Year arrives.
            </p>
          </div>
        </div>
      </section>

      <section className="action-section">
        <div className="section-eyebrow">
          ✧ YOUR CELEBRATION STARTS HERE ✧
        </div>

        <h2>
          Make memories
          <br />
          <span>worth celebrating.</span>
        </h2>

        <p>
          Gather your people. Set the mood. Let the magic begin.
        </p>

        <a href="/create" className="primary-button">
          Start Your Party ↗
        </a>
      </section>

      <section className="join-section" id="join-party">
        <div className="section-eyebrow">
          ✧ YOU&apos;RE INVITED ✧
        </div>

        <h2>Have a party code?</h2>

        <p>
          Enter your invitation code and get ready to celebrate.
        </p>

        <form className="join-form" onSubmit={joinParty}>
          <input
            type="text"
            value={partyCode}
            aria-label="Party code"
            aria-invalid={Boolean(partyCodeError)}
            aria-describedby={partyCodeError ? "party-code-error" : undefined}
            onChange={(event) => {
              setPartyCode(event.target.value);
              if (partyCodeError) setPartyCodeError("");
            }}
            placeholder="Enter your party code"
            maxLength={8}
          />

          <button
            className="primary-button"
            type="submit"
          >
            Join Party ↗
          </button>
        </form>
        {partyCodeError && (
          <p className="form-error" id="party-code-error" role="alert">
            {partyCodeError}
          </p>
        )}
      </section>

      <footer className="footer">
        <Link href="/" className="logo">
          <span>✦</span> MIDNIGHT MAGIC
        </Link>

        <p>
          Made with ✨ for the moments that matter.
        </p>

        <span>© 2026 Midnight Magic. All rights reserved.</span>
      </footer>
    </main>
  );
}
