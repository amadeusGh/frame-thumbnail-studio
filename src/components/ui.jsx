import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { clamp, hexToCss } from '../lib/editor';
import { getBrandPalette, getRecentColors, pushRecentColor, subscribeColors } from '../lib/colors';

export function Section({ title, action, children, className = '' }) {
  return (
    <section className={`section ${className}`}>
      <div className="section-head">
        <h3>{title}</h3>
        {action}
      </div>
      {children ? <div className="section-body">{children}</div> : null}
    </section>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <div className="toggle-row">
      <div className="toggle-text">
        <span className="control-label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  suffix = '',
  format,
  disabled = false,
}) {
  const display = format ? format(value) : `${Math.round(value * 100) / 100}${suffix}`;
  return (
    <div className={`control slider-control ${disabled ? 'is-disabled' : ''}`}>
      <div className="control-head">
        <span className="control-label">{label}</span>
        <span className="control-value">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function ColorField({ label, value, onChange, onEyedropper }) {
  const [text, setText] = useState(value || '#000000');
  const [recent, setRecent] = useState(getRecentColors);
  const [brand, setBrand] = useState(getBrandPalette);

  useEffect(() => {
    setText(value || '#000000');
  }, [value]);

  useEffect(
    () =>
      subscribeColors(() => {
        setRecent(getRecentColors());
        setBrand(getBrandPalette());
      }),
    [],
  );

  const commit = (next) => {
    const normalized = next.startsWith('#') ? next : `#${next}`;
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(normalized)) {
      const color = hexToCss(normalized);
      onChange(color);
      pushRecentColor(color);
    }
  };

  const quick = [...new Set([...recent, ...brand])].slice(0, 8);

  return (
    <div className="color-control">
      {label ? <span className="control-label color-label">{label}</span> : null}
      <label className="color-swatch" style={{ background: value }} title="Pick a color">
        <input
          type="color"
          value={hexToCss(value)}
          onChange={(event) => {
            onChange(event.target.value);
            pushRecentColor(event.target.value);
          }}
          aria-label={label || 'Color'}
        />
      </label>
      <input
        className="color-hex"
        value={text}
        spellCheck={false}
        onChange={(event) => {
          setText(event.target.value);
          commit(event.target.value);
        }}
        onBlur={() => setText(value || '#000000')}
        aria-label={label ? `${label}, HEX` : 'HEX'}
      />
      {onEyedropper ? (
        <button
          type="button"
          className="icon-btn eyedropper-btn"
          title="Eyedropper — pick color from canvas (I)"
          aria-label="Eyedropper"
          onClick={onEyedropper}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 22l1-1h3l9-9" />
            <path d="M3 21v-3l9-9" />
            <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4-.4a2.1 2.1 0 1 1 3 3l-3.8 3.6a2.1 2.1 0 1 1-3-3l.4-.4Z" />
          </svg>
        </button>
      ) : null}
      {quick.length ? (
        <div className="color-recents" aria-label="Recent and brand colors">
          {quick.map((color) => (
            <button
              key={color}
              type="button"
              className="color-recent-dot"
              style={{ background: color }}
              title={color}
              aria-label={`Use ${color}`}
              onClick={() => {
                onChange(color);
                pushRecentColor(color);
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min = -10000,
  max = 10000,
  step = 1,
  suffix = '',
  disabled = false,
}) {
  const display = Math.round(value * 100) / 100;
  const [text, setText] = useState(String(display));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(String(display));
  }, [display]);

  const commit = (raw) => {
    const number = Number(raw);
    if (Number.isFinite(number)) onChange(clamp(number, min, max));
  };

  return (
    <label className={`num-field ${disabled ? 'is-disabled' : ''}`}>
      <span className="num-label">{label}</span>
      <input
        type="number"
        value={text}
        step={step}
        disabled={disabled}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
          setText(String(display));
        }}
        onChange={(event) => {
          setText(event.target.value);
          if (event.target.value.trim() !== '' && event.target.value !== '-') {
            commit(event.target.value);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      {suffix ? <span className="num-suffix">{suffix}</span> : null}
    </label>
  );
}

export function Segmented({ value, onChange, options, accent = false, className = '' }) {
  return (
    <div className={`segmented ${accent ? 'accent' : ''} ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          title={option.title || option.label}
          aria-label={option.title || option.label}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          {option.label ? <span>{option.label}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Fold({ title, meta, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`fold ${open ? 'open' : ''}`}>
      <button type="button" className="fold-head" onClick={() => setOpen((value) => !value)}>
        <span>{title}</span>
        {meta ? <span className="fold-meta">{meta}</span> : null}
        <ChevronDown size={13} className="fold-chevron" />
      </button>
      {open ? <div className="fold-body">{children}</div> : null}
    </div>
  );
}
