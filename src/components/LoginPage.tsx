import { useState, useEffect } from "react";
import { Shield, Lock, User, AlertTriangle, Loader2, Fingerprint } from "lucide-react";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signIn(username, password);
    if (error) {
      setError("ACCESS DENIED // INVALID CREDENTIALS");
      setLoading(false);
    }
  };

  const d = new Date(now);
  const dateStr = d.toISOString().slice(0, 10).replace(/-/g, "");
  const timeStr = d.toTimeString().slice(0, 8);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-[#090b0d] overflow-hidden relative no-select">
      {/* Background grid */}
      <div className="absolute inset-0 tac-grid opacity-40" />
      <div className="absolute inset-0 thermal-noise" />

      {/* Scan line */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute left-0 right-0 h-32 bg-gradient-to-b from-transparent via-[#4a9a9a]/5 to-transparent scan-line" />
      </div>

      {/* Corner brackets */}
      <div className="absolute top-6 left-6 w-10 h-10 border-l-2 border-t-2 border-[#8a9a6b]/40" />
      <div className="absolute top-6 right-6 w-10 h-10 border-r-2 border-t-2 border-[#8a9a6b]/40" />
      <div className="absolute bottom-6 left-6 w-10 h-10 border-l-2 border-b-2 border-[#8a9a6b]/40" />
      <div className="absolute bottom-6 right-6 w-10 h-10 border-r-2 border-b-2 border-[#8a9a6b]/40" />

      {/* Top status bar */}
      <div className="absolute top-0 left-0 right-0 h-8 flex items-center justify-between px-6 border-b border-[#2a3239] bg-[#0d1013]/80">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-1.5 bg-[#5a8a4a] rounded-full blink" />
          <span className="label-faint">SYSTEM ONLINE // SECURE CHANNEL</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="label-faint">UTC {dateStr} / {timeStr}</span>
        </div>
      </div>

      {/* Login card */}
      <div className="relative w-[420px] max-w-[90vw] panel bg-[#0d1013]/95 backdrop-blur-sm">
        {/* Header */}
        <div className="flex flex-col items-center pt-8 pb-6 border-b border-[#2a3239]">
          <div className="relative mb-4">
            <Shield size={48} className="text-[#8a9a6b]" strokeWidth={1} />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#5a8a4a] rounded-full blink" />
          </div>
          <h1 className="text-[18px] font-bold tracking-[0.3em] text-[#c7ced4]">NIGHTSHIELD</h1>
          <p className="label-faint mt-1.5">MULTI-SPECTRAL THREAT DETECTION SYSTEM</p>
          <div className="mt-3 px-3 py-0.5 border border-[#c79a3a]/40">
            <span className="text-[9px] tracking-[0.2em] text-[#c79a3a] font-bold">RESTRICTED // OPS USE</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
          <div>
            <label className="label block mb-2">OPERATOR ID</label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525c64]" strokeWidth={1.5} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ENTER CALLSIGN"
                autoComplete="off"
                className="w-full bg-[#090b0d] border border-[#2a3239] text-[#c7ced4] text-[13px] tracking-[0.05em] px-10 py-3 outline-none focus:border-[#8a9a6b]/60 transition-colors placeholder:text-[#3d4750] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="label block mb-2">ACCESS KEY</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525c64]" strokeWidth={1.5} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ENTER AUTHORIZATION CODE"
                autoComplete="off"
                className="w-full bg-[#090b0d] border border-[#2a3239] text-[#c7ced4] text-[13px] tracking-[0.05em] px-10 py-3 outline-none focus:border-[#8a9a6b]/60 transition-colors placeholder:text-[#3d4750] font-mono"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 border border-[#c8392f]/40 bg-[#c8392f]/10 fade-in">
              <AlertTriangle size={14} className="text-[#c8392f] flex-shrink-0" strokeWidth={1.5} />
              <span className="text-[11px] text-[#c8392f] tracking-[0.05em] font-bold">{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !username || !password}
            className="w-full flex items-center justify-center gap-2 py-3 border border-[#8a9a6b]/50 bg-[#8a9a6b]/10 text-[#c7ced4] text-[12px] tracking-[0.15em] font-bold hover:bg-[#8a9a6b]/20 hover:border-[#8a9a6b] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 size={15} className="animate-spin" strokeWidth={1.5} />
                AUTHENTICATING...
              </>
            ) : (
              <>
                <Fingerprint size={15} strokeWidth={1.5} />
                INITIATE SECURE LOGIN
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-[#2a3239] flex items-center justify-between">
          <span className="label-faint">SECURE CHANNEL // AES-256</span>
          <span className="label-faint">v3.1.0</span>
        </div>
      </div>

      {/* Bottom status */}
      <div className="absolute bottom-0 left-0 right-0 h-8 flex items-center justify-center border-t border-[#2a3239] bg-[#0d1013]/80">
        <span className="label-faint">NIGHTSHIELD DEFENSE SYSTEMS // ALL RIGHTS RESERVED</span>
      </div>
    </div>
  );
}
