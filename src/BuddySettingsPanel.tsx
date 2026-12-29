import { Camera, Film, X } from "lucide-react";
import type { CSSProperties } from "react";
import { hatChoices, type BuddySettings } from "./buddySettings";

type BuddySettingsPanelProps = {
  settings: BuddySettings;
  onChange: (changes: Partial<BuddySettings>) => void;
  onClose: () => void;
  stats: Array<{ label: string; value: string }>;
  listenStatus: string;
  weatherStatus: string;
  onSnapshot: () => void;
  onRecordClip: () => void;
  recording: boolean;
};

const toggles: Array<{ key: keyof BuddySettings; label: string; hint: string }> = [
  { key: "activities", label: "Activities", hint: "Skating, sports, and other things between dances" },
  { key: "gestures", label: "Act out lyrics", hint: "Pointing, waving, phone to the ear when the words say so" },
  { key: "lyricWeather", label: "Lyric weather", hint: "Rain, snow, hearts... from the words being sung" },
  { key: "passersBy", label: "Passers-by", hint: "People and animals walking past" },
  { key: "outfits", label: "Outfits", hint: "Hats to suit the song" },
  { key: "scenery", label: "Scenery and crowd", hint: "Stage, skatepark, beach, or city, and a crowd for big moments" },
  { key: "timeOfDay", label: "Time of day", hint: "Night sky at night, sunrise in the morning" },
  { key: "albumColors", label: "Album colours", hint: "Props, scenery, and buttons pick up a colour from the album art" }
];

function rangeStyle(value: number) {
  return { "--range-progress": `${value}%` } as CSSProperties;
}

export default function BuddySettingsPanel({
  settings,
  onChange,
  onClose,
  stats,
  listenStatus,
  weatherStatus,
  onSnapshot,
  onRecordClip,
  recording
}: BuddySettingsPanelProps) {
  return (
    <div className="theme-popover buddy-settings" role="dialog" aria-label="Buddy settings">
      <div className="theme-popover-header">
        <div>
          <strong>Buddy settings</strong>
          <span>What he gets up to while you listen.</span>
        </div>
        <button className="theme-icon-button" type="button" aria-label="Close buddy settings" title="Close" onClick={onClose}>
          <X size={15} />
        </button>
      </div>

      <label className="background-strength-field">
        <span>Chill ↔ chaotic</span>
        <output>{settings.chaos}%</output>
        <input
          type="range"
          min="0"
          max="100"
          value={settings.chaos}
          style={rangeStyle(settings.chaos)}
          aria-label={`Chaos ${settings.chaos}%`}
          onChange={(event) => onChange({ chaos: Number(event.target.value) })}
        />
      </label>

      <label className="background-strength-field" title="Higher is smoother but uses more CPU. On battery he stays at 20.">
        <span>Smoothness</span>
        <output>{settings.fps} fps</output>
        <input
          type="range"
          min="20"
          max="60"
          step="10"
          value={settings.fps}
          style={rangeStyle(((settings.fps - 20) / 40) * 100)}
          aria-label={`Smoothness ${settings.fps} frames a second`}
          onChange={(event) => onChange({ fps: Number(event.target.value) })}
        />
      </label>

      <div className="buddy-toggles">
        {toggles.map((toggle) => (
          <label className="buddy-toggle" key={toggle.key} title={toggle.hint}>
            <input
              type="checkbox"
              checked={Boolean(settings[toggle.key])}
              onChange={(event) => onChange({ [toggle.key]: event.target.checked } as Partial<BuddySettings>)}
            />
            <span>{toggle.label}</span>
          </label>
        ))}
      </div>

      {settings.outfits && (
        <label className="buddy-hat">
          <span>Hat</span>
          <select value={settings.hat} onChange={(event) => onChange({ hat: event.target.value as BuddySettings["hat"] })}>
            {hatChoices.map((hat) => (
              <option key={hat} value={hat}>
                {hat === "auto" ? "Auto (suits the song)" : hat.replace("-", " ")}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="buddy-section">
        <label className="buddy-toggle" title="Uses macOS Screen Recording access to hear the system audio; nothing is recorded or sent anywhere">
          <input type="checkbox" checked={settings.listen} onChange={(event) => onChange({ listen: event.target.checked })} />
          <span>Listen to the music</span>
        </label>
        <span className="buddy-hint">{listenStatus}</span>
      </div>

      <div className="buddy-section">
        <label className="buddy-toggle" title="Looks up the weather for your city with Open-Meteo">
          <input type="checkbox" checked={settings.localWeather} onChange={(event) => onChange({ localWeather: event.target.checked })} />
          <span>Real weather</span>
        </label>
        {settings.localWeather && (
          <input
            className="buddy-city"
            type="text"
            placeholder="Your city"
            value={settings.city}
            aria-label="City for real weather"
            onChange={(event) => onChange({ city: event.target.value })}
          />
        )}
        <span className="buddy-hint">{weatherStatus}</span>
      </div>

      <div className="buddy-actions">
        <button type="button" className="custom-theme-toggle" onClick={onSnapshot} title="Save a picture of the overlay">
          <Camera size={13} /> Snapshot
        </button>
        <button type="button" className={recording ? "custom-theme-toggle active" : "custom-theme-toggle"} onClick={onRecordClip} disabled={recording} title="Record the next 10 seconds">
          <Film size={13} /> {recording ? "Recording…" : "Record 10s clip"}
        </button>
      </div>

      {stats.length > 0 && (
        <div className="buddy-stats">
          {stats.map((stat) => (
            <div key={stat.label}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
