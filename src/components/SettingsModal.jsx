import { useState } from 'react';
import { Settings, Volume2, Music, Moon, Sun, Sparkles, Vibrate, Trash2, Check } from 'lucide-react';
import Modal from './Modal.jsx';
import Toggle from './Toggle.jsx';
import Segmented from './Segmented.jsx';
import Button from './Button.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import { useSettings } from '../state/SettingsContext.jsx';
import { useStats } from '../state/StatsContext.jsx';
import { canVibrate } from '../lib/haptics.js';

function Row({ icon: Icon, title, description, control, htmlFor }) {
  return (
    <div className="setting-row">
      <span className="setting-icon" aria-hidden="true">
        <Icon strokeWidth={2.1} />
      </span>
      <div className="setting-text">
        <label className="setting-title" htmlFor={htmlFor}>
          {title}
        </label>
        {description && <span className="setting-desc">{description}</span>}
      </div>
      <div className="setting-control">{control}</div>
    </div>
  );
}

export default function SettingsModal({ open, onClose }) {
  const { settings, update, systemReduced } = useSettings();
  const { reset, summary } = useStats();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);
  const vibrationSupported = canVibrate();

  return (
    <>
      <Modal open={open && !confirming} onClose={onClose} title="Settings" icon={Settings} size="md" className="settings-modal">
        <div className="settings-group" role="group" aria-label="Audio">
          <p className="settings-group-label">Audio</p>
          <Row
            icon={Volume2}
            title="Sound effects"
            description="Taps, wins and UI feedback"
            htmlFor="set-sound"
            control={<Toggle id="set-sound" checked={settings.sound} onChange={(v) => update('sound', v)} label="Sound effects" />}
          />
          <Row
            icon={Music}
            title="Background music"
            description="Soft ambient soundtrack"
            htmlFor="set-music"
            control={<Toggle id="set-music" checked={settings.music} onChange={(v) => update('music', v)} label="Background music" />}
          />
        </div>

        <div className="settings-group" role="group" aria-label="Display">
          <p className="settings-group-label">Display</p>
          <Row
            icon={settings.theme === 'dark' ? Moon : Sun}
            title="Theme"
            description="Choose your look"
            control={
              <Segmented
                label="Theme"
                className="segmented-sm"
                value={settings.theme}
                onChange={(v) => update('theme', v)}
                options={[
                  { value: 'dark', label: 'Dark', icon: Moon },
                  { value: 'light', label: 'Light', icon: Sun },
                ]}
              />
            }
          />
          <Row
            icon={Sparkles}
            title="Animations"
            description={systemReduced ? 'Reduced by your system setting' : 'Motion, transitions and confetti'}
            htmlFor="set-anim"
            control={
              <Toggle id="set-anim" checked={settings.animations} onChange={(v) => update('animations', v)} label="Animations" />
            }
          />
          <Row
            icon={Vibrate}
            title="Vibration"
            description={vibrationSupported ? 'Haptic feedback on supported devices' : 'Not supported on this device'}
            htmlFor="set-vibe"
            control={
              <Toggle id="set-vibe" checked={settings.vibration} onChange={(v) => update('vibration', v)} label="Vibration" />
            }
          />
        </div>

        <div className="settings-group" role="group" aria-label="Data">
          <p className="settings-group-label">Data</p>
          <Row
            icon={Trash2}
            title="Reset statistics"
            description={cleared ? 'Statistics cleared' : `${summary.total} ${summary.total === 1 ? 'game' : 'games'} recorded`}
            control={
              <Button
                variant="danger"
                size="sm"
                icon={cleared ? Check : undefined}
                disabled={summary.total === 0}
                onClick={() => setConfirming(true)}
              >
                {cleared ? 'Done' : 'Reset'}
              </Button>
            }
          />
        </div>
      </Modal>
      <ConfirmDialog
        open={open && confirming}
        title="Reset statistics?"
        message="This permanently deletes all recorded games, wins and match history on this device. Your settings are kept."
        confirmLabel="Reset everything"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          reset();
          setCleared(true);
          setConfirming(false);
          setTimeout(() => setCleared(false), 2400);
        }}
      />
    </>
  );
}
