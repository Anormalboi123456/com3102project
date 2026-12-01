"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

type Suggestion = {
  username: string;
  student_id: string | null;
  programme: string | null;
  entrance_year: number | null;
};

type Friend = {
  friend_username: string;
  student_id: string | null;
  programme: string | null;
  entrance_year: number | null;
  friends_since: string;
};

type Pending = {
  friendship_id: number;
  requester_username: string;
  programme: string | null;
  student_id: string | null;
  created_at: string;
};

type Reference = {
  reference_id: number;
  title: string;
  module_code: string | null;
  reference_type: string;
  url: string | null;
  description: string | null;
  shared_by: string;
  created_at: string;
};

const REF_TYPES = ["Website", "Article", "Book", "Video", "Other"] as const;

export default function SocialPage() {
  const { isLoggedIn, username, role } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [myProgramme, setMyProgramme] = useState<string | null>(null);
  const [isStudent, setIsStudent] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [references, setReferences] = useState<Reference[]>([]);

  const [activeTab, setActiveTab] = useState<"suggest" | "friends" | "refs">("suggest");

  // Share form
  const [showShare, setShowShare] = useState(false);
  const [refTitle, setRefTitle] = useState("");
  const [refModule, setRefModule] = useState("");
  const [refType, setRefType] = useState<(typeof REF_TYPES)[number]>("Website");
  const [refUrl, setRefUrl] = useState("");
  const [refDesc, setRefDesc] = useState("");
  const [sharing, setSharing] = useState(false);
  const [moduleFilter, setModuleFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = moduleFilter.trim()
        ? `/api/social?module=${encodeURIComponent(moduleFilter.trim())}`
        : "/api/social";
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not load social data.");
        return;
      }
      setMyProgramme(data.myProgramme ?? null);
      setIsStudent(!!data.isStudent);
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      setFriends(Array.isArray(data.friends) ? data.friends : []);
      setPending(Array.isArray(data.pendingReceived) ? data.pendingReceived : []);
      setReferences(Array.isArray(data.references) ? data.references : []);
    } catch {
      setError("Network error while loading social page.");
    } finally {
      setLoading(false);
    }
  }, [moduleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function requestFriend(target: string) {
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request_friend", target_username: target }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not send friend request.");
        return;
      }
      setNotice(`Friend request sent to ${target}.`);
      await load();
    } catch {
      setError("Network error.");
    }
  }

  async function acceptFriend(id: number, from: string) {
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept_friend", friendship_id: id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not accept request.");
        return;
      }
      setNotice(`You are now friends with ${from}.`);
      await load();
    } catch {
      setError("Network error.");
    }
  }

  async function shareReference(e: FormEvent) {
    e.preventDefault();
    setSharing(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "share_reference",
          title: refTitle.trim(),
          module_code: refModule.trim(),
          reference_type: refType,
          url: refUrl.trim(),
          description: refDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not share reference.");
        return;
      }
      setRefTitle("");
      setRefUrl("");
      setRefDesc("");
      setShowShare(false);
      setNotice("Reference shared successfully!");
      setActiveTab("refs");
      await load();
    } catch {
      setError("Network error.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="home-wrap">
      <h1 className="home-title">HSU Social</h1>
      <p className="home-muted">
        Connect with classmates in your programme and share useful assignment references.
      </p>

      <div className="role-banner">
        <div>
          <span
            className={`role-badge ${
              role === "Staff"
                ? "role-badge-staff"
                : role === "Student"
                  ? "role-badge-student"
                  : "role-badge-public"
            }`}
          >
            {role} Mode
          </span>{" "}
          {isLoggedIn ? (
            <span>
              Signed in as <b>{username}</b>
              {myProgramme ? ` · Programme: ${myProgramme}` : ""}
              {isStudent ? " · Friend suggestions based on your major." : ""}
            </span>
          ) : (
            <span>
              <Link className="section-link" href="/Login">
                Log in
              </Link>{" "}
              as a student to see friend suggestions and share references.
            </span>
          )}
        </div>
        {isLoggedIn && (
          <button
            type="button"
            className="home-button btn-small"
            onClick={() => {
              setShowShare((v) => !v);
              setActiveTab("refs");
            }}
          >
            {showShare ? "Close Form" : "+ Share Reference"}
          </button>
        )}
      </div>

      {error && (
        <div className="status-error" role="alert">
          {error}
        </div>
      )}
      {notice && <div className="home-ok" style={{ marginBottom: "1rem" }}>{notice}</div>}

      {/* TABS */}
      <div className="home-card">
        <div className="cal-toolbar">
          <div className="cal-nav-group">
            <button
              type="button"
              className={`btn-secondary ${activeTab === "suggest" ? "active-tab" : ""}`}
              onClick={() => setActiveTab("suggest")}
            >
              Friend Suggestions ({suggestions.length})
            </button>
            <button
              type="button"
              className={`btn-secondary ${activeTab === "friends" ? "active-tab" : ""}`}
              onClick={() => setActiveTab("friends")}
            >
              My Friends ({friends.length})
            </button>
            <button
              type="button"
              className={`btn-secondary ${activeTab === "refs" ? "active-tab" : ""}`}
              onClick={() => setActiveTab("refs")}
            >
              Assignment References ({references.length})
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="home-card">
          <p className="home-muted" style={{ margin: 0 }}>Loading...</p>
        </div>
      ) : (
        <>
          {/* SUGGESTIONS */}
          {activeTab === "suggest" && (
            <div className="home-card">
              <h2>Students in your major</h2>
              {!isLoggedIn || !isStudent ? (
                <p className="home-muted">Log in with a student account to see suggestions based on your programme.</p>
              ) : suggestions.length === 0 ? (
                <p className="home-muted">No more suggestions right now. You may already be connected with everyone in your programme, or no other students share your programme yet.</p>
              ) : (
                <div className="activities-grid">
                  {suggestions.map((s) => (
                    <div className="activity-card" key={s.username}>
                      <div>
                        <h3 style={{ margin: "0 0 0.3rem 0", fontSize: "18px" }}>{s.username}</h3>
                        <p className="home-note" style={{ margin: 0 }}>
                          {s.student_id || "—"} · Entrance {s.entrance_year ?? "—"}
                        </p>
                        <p className="home-muted" style={{ marginTop: "0.4rem" }}>
                          {s.programme}
                        </p>
                      </div>
                      <div style={{ marginTop: "0.75rem" }}>
                        <button
                          type="button"
                          className="home-button btn-small"
                          onClick={() => requestFriend(s.username)}
                        >
                          Add Friend
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* FRIENDS + PENDING */}
          {activeTab === "friends" && (
            <>
              {pending.length > 0 && (
                <div className="home-card">
                  <h2>Pending Requests</h2>
                  {pending.map((p) => (
                    <div className="home-activity" key={p.friendship_id}>
                      <b>{p.requester_username}</b> · {p.programme || "—"}
                      <br />
                      <span className="home-muted">Requested {p.created_at}</span>
                      <div style={{ marginTop: "0.4rem" }}>
                        <button
                          type="button"
                          className="home-button btn-small"
                          onClick={() => acceptFriend(p.friendship_id, p.requester_username)}
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="home-card">
                <h2>My Friends</h2>
                {friends.length === 0 ? (
                  <p className="home-muted">You have no friends yet. Check the Suggestions tab!</p>
                ) : (
                  friends.map((f) => (
                    <div className="home-activity" key={f.friend_username}>
                      <b>{f.friend_username}</b> · {f.programme || "—"}
                      <br />
                      <span className="home-muted">
                        {f.student_id || "—"} · Friends since {f.friends_since}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* REFERENCES */}
          {activeTab === "refs" && (
            <>
              {showShare && isLoggedIn && (
                <div className="home-card">
                  <h2>Share an Assignment Reference</h2>
                  <form onSubmit={shareReference}>
                    <div className="form-grid-2">
                      <div>
                        <label className="home-label">Title *</label>
                        <input
                          className="home-input"
                          value={refTitle}
                          onChange={(e) => setRefTitle(e.target.value)}
                          placeholder="e.g. Next.js Docs – App Router"
                          required
                          maxLength={200}
                        />
                      </div>
                      <div>
                        <label className="home-label">Module Code</label>
                        <input
                          className="home-input"
                          value={refModule}
                          onChange={(e) => setRefModule(e.target.value)}
                          placeholder="e.g. COM3102"
                          maxLength={32}
                        />
                      </div>
                    </div>
                    <div className="form-grid-2">
                      <div>
                        <label className="home-label">Type</label>
                        <select
                          className="home-input"
                          value={refType}
                          onChange={(e) => setRefType(e.target.value as (typeof REF_TYPES)[number])}
                        >
                          {REF_TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="home-label">URL (optional)</label>
                        <input
                          className="home-input"
                          value={refUrl}
                          onChange={(e) => setRefUrl(e.target.value)}
                          placeholder="https://..."
                          maxLength={500}
                        />
                      </div>
                    </div>
                    <label className="home-label">Notes / Description</label>
                    <textarea
                      className="home-textarea"
                      value={refDesc}
                      onChange={(e) => setRefDesc(e.target.value)}
                      rows={3}
                      placeholder="Why is this useful for the assignment?"
                    />
                    <button className="home-button" type="submit" disabled={sharing}>
                      {sharing ? "Sharing..." : "Share Reference"}
                    </button>
                  </form>
                </div>
              )}

              <div className="home-card">
                <div className="section-header-row">
                  <h2>Shared References</h2>
                  <input
                    className="filter-search"
                    style={{ maxWidth: 220 }}
                    value={moduleFilter}
                    onChange={(e) => setModuleFilter(e.target.value)}
                    placeholder="Filter by module (e.g. COM3102)"
                  />
                </div>
                {references.length === 0 ? (
                  <p className="home-muted">No references yet. Be the first to share one!</p>
                ) : (
                  references.map((r) => (
                    <div className="event-list-card" key={r.reference_id}>
                      <div className="section-header-row" style={{ marginBottom: "0.3rem" }}>
                        <b>{r.title}</b>
                        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                          <span className="pill-tag">{r.reference_type}</span>
                          {r.module_code && <span className="pill-tag pill-info">{r.module_code}</span>}
                        </div>
                      </div>
                      {r.description && <p className="home-muted">{r.description}</p>}
                      {r.url && (
                        <p style={{ margin: "0.3rem 0" }}>
                          <a className="section-link" href={r.url} target="_blank" rel="noreferrer">
                            Open link →
                          </a>
                        </p>
                      )}
                      <p className="home-note" style={{ margin: 0 }}>
                        Shared by {r.shared_by} · {r.created_at}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
