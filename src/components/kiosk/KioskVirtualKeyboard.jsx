import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { KioskButton } from './KioskButton.jsx';
import { getContrastTextColor, hexToRgba, KIOSK_KEYBOARD_ROWS } from './kioskTheme.js';

function KeyboardKey({ children, onPress, disabled, span = 1, label }) {
  const wide = span > 1;
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onPress?.();
      }}
      style={{
        gridColumn: wide ? `span ${span}` : undefined,
        height: 'clamp(62px, 8.2vh, 92px)',
        minWidth: 0,
        minHeight: 'auto',
        padding: 0,
        borderRadius: 12,
        border: '1px solid #cbd5e1',
        background: wide ? '#f1f5f9' : '#ffffff',
        color: wide ? '#334155' : '#0f172a',
        fontSize: wide ? 'clamp(16px, 1.6vw, 22px)' : 'clamp(22px, 2.2vw, 30px)',
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        boxShadow: '0 1px 0 #cbd5e1',
        touchAction: 'manipulation',
      }}
    >
      {children}
    </motion.button>
  );
}

export function KioskVirtualKeyboard({
  value = '',
  onChange,
  onSubmit,
  variant = 'docked',
  letterCase = 'lower',
  maxLength = 48,
  allowSpace = true,
  disabled = false,
  busy = false,
  submitLabel,
  busyLabel,
  submitDisabled = false,
  accent = '#6d28d9',
  onBlur,
}) {
  const { t } = useTranslation();
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const isDisabled = disabled || busy;
  const isEmpty = !value;
  const actionLabel = submitLabel || t('kiosk.keyboard.done');
  const actionTextColor = getContrastTextColor(accent);
  const isActionDisabled = isDisabled || submitDisabled;

  const update = (next) => {
    const clipped = next.slice(0, maxLength);
    if (clipped === latestValueRef.current) return;
    latestValueRef.current = clipped;
    onChange(clipped);
  };

  const append = (char) => {
    const normalized = letterCase === 'upper' ? char.toUpperCase() : char.toLowerCase();
    update(`${latestValueRef.current}${normalized}`);
  };

  return (
    <div
      className={`kiosk-virtual-keyboard kiosk-virtual-keyboard-${variant}`}
      role="group"
      aria-label={t('kiosk.keyboard.label')}
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => event.stopPropagation()}
      onBlur={onBlur}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(10, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        {KIOSK_KEYBOARD_ROWS.flat().map((char) => (
          <KeyboardKey key={char} label={char} disabled={isDisabled} onPress={() => append(char)}>
            {char}
          </KeyboardKey>
        ))}
        <KeyboardKey
          span={2}
          label={t('kiosk.keyboard.backspace')}
          disabled={isDisabled || isEmpty}
          onPress={() => update(latestValueRef.current.slice(0, -1))}
        >
          <Delete size={28} />
        </KeyboardKey>
        <KeyboardKey
          span={7}
          disabled={isDisabled || !allowSpace}
          onPress={() => append(' ')}
        >
          {t('kiosk.keyboard.space')}
        </KeyboardKey>
        <KeyboardKey
          span={3}
          disabled={isDisabled || isEmpty}
          onPress={() => update('')}
        >
          {t('kiosk.keyboard.clear')}
        </KeyboardKey>
      </div>

      <KioskButton
        variant="sheet"
        accent={accent}
        textColor={actionTextColor}
        motionButton
        motionProps={{
          whileTap: isActionDisabled ? undefined : { scale: 0.98 },
        }}
        disabled={isActionDisabled}
        onClick={(e) => {
          e.stopPropagation();
          onSubmit?.();
        }}
      >
        {busy ? (
          <>
            <motion.span
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              style={{
                width: 20,
                height: 20,
                borderRadius: 999,
                border: `2.5px solid ${hexToRgba(actionTextColor, 0.3)}`,
                borderTopColor: actionTextColor,
              }}
            />
            {busyLabel || actionLabel}
          </>
        ) : (
          actionLabel
        )}
      </KioskButton>
    </div>
  );
}
