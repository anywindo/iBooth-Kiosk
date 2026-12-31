import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { AppShell } from '../components/AppShell';
import { useStore, getFirstKioskGate, getNextKioskGate } from '../core/useStore';
import { useKioskStore } from '../store/kioskStore';
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_KIOSK_SETTINGS } from '../core/constants.js';
import { applyBleedToCanvas, resolveActiveExportSettings } from '../core/exportCompose.js';
import { Printer, Lock, Key, Home as HomeIcon, RefreshCw, Maximize2, Minimize2, Eye, Upload, Clock, FileText, QrCode, Palette, RotateCcw, Download, Camera } from 'lucide-react';
import { isElectron } from '../core/platform.js';
import { getSettingsPinLength, hasSettingsPin, isValidPinFormat, PIN_LENGTH, recordSettingsPinLength, saveSettingsPin, verifySettingsPin } from '../core/settingsPin.js';
import { PinLockOverlay } from '../components/PinLockOverlay.jsx';
import { KioskWelcomeScreen } from '../components/KioskWelcomeScreen.jsx';
import { KioskTermsScreen } from '../components/KioskTermsScreen.jsx';
import { KioskPaymentScreen } from '../components/KioskPaymentScreen.jsx';
import { AboutModal } from '../components/AboutModal.jsx';
import { Button } from '../components/Button';
import { Input } from '../components/ui/Input';
import { Label } from '../components/ui/Label';
import { Select } from '../components/ui/Select';
import { Sidebar, SidebarHeader, SidebarGroup, SidebarItem } from '../components/ui/Sidebar';
import { HigSettingsPane, HigSettingsHeader, HigSettingsSection, HigSettingsRow, HigSwitch } from '../components/ui/HigSettings.jsx';
import { KioskTenantSettings } from '../components/settings/KioskTenantSettings.jsx';
import packageJson from '../../package.json';
import changelogText from '../../CHANGELOG.md?raw';


function parseChangelog(markdown) {
  if (!markdown) return [];
  return markdown
    .split(/(?=^##\s)/m)
    .map((block) => block.trim())
    .filter((block) => block.startsWith('##'))
    .map((block) => {
      const lines = block.split('\n');
      const rawHeader = lines[0].replace(/^##\s+/, '').trim();
      const match = rawHeader.match(/^\[([^\]]+)\]\s*-\s*([^\s]+)(?:\s*-\s*(.+))?$/);
      const version = match ? match[1].trim() : rawHeader;
      const date = match ? match[2].trim() : '';
      const title = match && match[3] ? match[3].trim() : rawHeader;
      const items = lines
        .slice(1)
        .map((line) => line.trim())
        .filter((line) => line.startsWith('- '))
        .map((line) => line.replace(/^-\s+/, '').replace(/\*\*/g, '').replace(/`/g, ''));
      return {
        key: `${version}-${date}`,
        version,
        date,
        title,
        items,
        label: date ? `${version} (${date})` : version
      };
    });
}

export default function ProfileScreen({ navigate }) {
  const { t } = useTranslation();
  const location = useLocation();
  const [showAboutModal, setShowAboutModal] = useState(false);
  const menu = (
    <div style={{ display: 'flex', gap: '8px' }}>
      <button className="menu-dropdown-button" onClick={() => navigate('/')} title={t('booth.returnHome')} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><HomeIcon size={16} /><span>{t('common.home')}</span></button>
    </div>
  );

  const urlParams = new URLSearchParams(location.search);
  const requestedSubTab = urlParams.get('sub');
  const validSubTabs = ['hardware', 'kiosk', 'payment', 'branding', 'security', 'updates'];
  const [settingsSubTab, setSettingsSubTab] = useState(
    requestedSubTab && validSubTabs.includes(requestedSubTab)
      ? requestedSubTab
      : 'hardware'
  );

  const settingsCategories = [
    { id: 'hardware', label: t('settingsTabs.hardware'), icon: Printer },
    { id: 'kiosk', label: t('settingsTabs.kiosk'), icon: Maximize2 },
    { id: 'payment', label: t('settingsTabs.payment'), icon: QrCode },
    { id: 'branding', label: t('settingsTabs.branding'), icon: Palette },
    { id: 'security', label: t('settingsTabs.security'), icon: Lock },
    { id: 'updates', label: t('update.sidebarTitle'), icon: Download }
  ];

  const changelogReleases = useMemo(() => parseChangelog(changelogText), []);
  const [selectedChangelogKey, setSelectedChangelogKey] = useState('');
  const selectedChangelog =
    changelogReleases.find((release) => release.key === selectedChangelogKey) || changelogReleases[0] || null;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sub = params.get('sub');
    if (sub && validSubTabs.includes(sub)) {
      setSettingsSubTab(sub);
    }
  }, [location.search]);

  // Settings PIN lock state (Electron only)
  const [hasPinConfigured, setHasPinConfigured] = useState(() => hasSettingsPin());
  const remoteUnlockUntil = useKioskStore((s) => s.remoteUnlockUntil);
  const [isSettingsUnlocked, setIsSettingsUnlocked] = useState(
    () => useKioskStore.getState().remoteUnlockUntil > Date.now()
  );

  // True while the current unlock came only from a remote command, so it must expire with it
  const unlockedRemotelyRef = useRef(useKioskStore.getState().remoteUnlockUntil > Date.now());

  useEffect(() => {
    const remainingMs = remoteUnlockUntil - Date.now();
    if (remainingMs <= 0) {
      if (unlockedRemotelyRef.current) {
        unlockedRemotelyRef.current = false;
        setIsSettingsUnlocked(false);
      }
      return undefined;
    }

    if (!isSettingsUnlocked) {
      unlockedRemotelyRef.current = true;
      setIsSettingsUnlocked(true);
    }

    const timer = setTimeout(() => {
      if (!unlockedRemotelyRef.current) return;
      unlockedRemotelyRef.current = false;
      setIsSettingsUnlocked(false);
      setChangePinStatus(null);
      useStore.getState().showToast('Remote unlock expired. Settings locked.', 'info');
    }, remainingMs);
    return () => clearTimeout(timer);
  }, [remoteUnlockUntil]);

  // Change PIN state inside Settings (Electron only)
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [changePinStatus, setChangePinStatus] = useState(null);
  const [isChangingPin, setIsChangingPin] = useState(false);

  const handleSetupPin = async (pin) => {
    await saveSettingsPin(pin);
    setHasPinConfigured(true);
    unlockedRemotelyRef.current = false;
    setIsSettingsUnlocked(true);
    useStore.getState().showToast('Settings PIN created.', 'success');
  };

  const handleVerifyPin = async (pin) => {
    const ok = await verifySettingsPin(pin);
    if (ok) {
      recordSettingsPinLength(pin);
      unlockedRemotelyRef.current = false;
      setIsSettingsUnlocked(true);
    }
    return ok;
  };

  const handleChangePinSubmit = async (e) => {
    e.preventDefault();
    setChangePinStatus(null);
    if (!currentPin.trim()) {
      setChangePinStatus({ type: 'error', message: 'Please enter your current PIN.' });
      return;
    }
    if (!isValidPinFormat(newPin)) {
      setChangePinStatus({ type: 'error', message: `New PIN must be ${PIN_LENGTH} digits.` });
      return;
    }
    if (newPin !== confirmNewPin) {
      setChangePinStatus({ type: 'error', message: 'New PINs do not match.' });
      return;
    }
    setIsChangingPin(true);
    try {
      const valid = await verifySettingsPin(currentPin);
      if (!valid) {
        setChangePinStatus({ type: 'error', message: 'Current PIN is incorrect.' });
        return;
      }
      await saveSettingsPin(newPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');
      setChangePinStatus({ type: 'success', message: 'Settings PIN updated successfully.' });
      useStore.getState().showToast('Settings PIN updated.', 'success');
    } catch (err) {
      setChangePinStatus({ type: 'error', message: err?.message || 'Failed to update PIN.' });
    } finally {
      setIsChangingPin(false);
    }
  };

  const handleLockSettings = () => {
    unlockedRemotelyRef.current = false;
    setIsSettingsUnlocked(false);
    setChangePinStatus(null);
  };

  // Printer & export settings
  const printerSettings = useStore((s) => s.printerSettings);
  const setPrinterSettings = useStore((s) => s.setPrinterSettings);
  const cameraSettings = useStore((s) => s.cameraSettings);
  const setCameraSettings = useStore((s) => s.setCameraSettings);
  const kioskSettings = useStore((s) => s.kioskSettings);
  const setKioskSettings = useStore((s) => s.setKioskSettings);
  const exportSettings = useStore((s) => s.exportSettings);
  const setExportSettings = useStore((s) => s.setExportSettings);
  const [availablePrinters, setAvailablePrinters] = useState([]);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [isLoadingCameras, setIsLoadingCameras] = useState(false);
  const [isTestingPrint, setIsTestingPrint] = useState(false);
  const [isTestingCamera, setIsTestingCamera] = useState(false);
  const [cameraTestError, setCameraTestError] = useState('');
  const cameraTestVideoRef = useRef(null);
  const cameraTestStreamRef = useRef(null);
  const [kioskEnabled, setKioskEnabled] = useState(false);
  const [isTogglingKiosk, setIsTogglingKiosk] = useState(false);
  const [isPreviewingWelcome, setIsPreviewingWelcome] = useState(false);
  const [isPreviewingTerms, setIsPreviewingTerms] = useState(false);
  const [isPreviewingPayment, setIsPreviewingPayment] = useState(false);
  const setIsKioskActive = useStore((s) => s.setIsKioskActive);
  const kioskStep = useStore((s) => s.kioskStep);
  const setKioskStep = useStore((s) => s.setKioskStep);
  const startKioskSessionTimer = useStore((s) => s.startKioskSessionTimer);
  const extendKioskSessionTimer = useStore((s) => s.extendKioskSessionTimer);
  const clearKioskSessionTimer = useStore((s) => s.clearKioskSessionTimer);
  const resetKioskSessionToStart = useStore((s) => s.resetKioskSessionToStart);

  const handleKioskImageUpload = (event, field) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      useStore.getState().showToast('Please select a valid image file.', 'error');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      useStore.getState().showToast('Image must be smaller than 2.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setKioskSettings({ ...kioskSettings, [field]: reader.result });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };
  const [printerOptionsList, setPrinterOptionsList] = useState([]);
  const [isLoadingPrinterOptions, setIsLoadingPrinterOptions] = useState(false);

  const stopCameraTest = () => {
    if (cameraTestStreamRef.current) {
      cameraTestStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraTestStreamRef.current = null;
    }
    if (cameraTestVideoRef.current) {
      cameraTestVideoRef.current.srcObject = null;
    }
    setIsTestingCamera(false);
  };

  const handleToggleCameraTest = async () => {
    if (isTestingCamera) {
      stopCameraTest();
      return;
    }
    setCameraTestError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraTestError(t('settingsTabs.cameraTestError'));
      return;
    }
    try {
      const constraints = { video: { width: 1280, height: 720 }, audio: false };
      if (cameraSettings?.deviceId) {
        constraints.video.deviceId = { exact: cameraSettings.deviceId };
      }
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      cameraTestStreamRef.current = stream;
      setIsTestingCamera(true);
      requestAnimationFrame(() => {
        if (cameraTestVideoRef.current) {
          cameraTestVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraTestError(t('settingsTabs.cameraTestError'));
      stopCameraTest();
    }
  };

  useEffect(() => {
    return () => {
      if (cameraTestStreamRef.current) {
        cameraTestStreamRef.current.getTracks().forEach((track) => track.stop());
        cameraTestStreamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (settingsSubTab !== 'hardware') {
      stopCameraTest();
    }
  }, [settingsSubTab]);

  const handleTestPrint = async () => {
    if (!isElectron() || !window.electronAPI?.print?.printImage || isTestingPrint) return;
    setIsTestingPrint(true);
    const showToast = useStore.getState().showToast;
    showToast(t('toasts.sendingToPrinter'), 'info');
    try {
      const exportSettings = resolveActiveExportSettings(useStore.getState().exportSettings);
      const scale = (Number(exportSettings.ppi) || 300) / 300;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(1200 * scale);
      canvas.height = Math.round(1800 * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1200, 1800);

      // Border frame for alignment check
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 16;
      ctx.strokeRect(24, 24, 1200 - 48, 1800 - 48);

      // Color bars
      const colors = ['#6000ff', '#2563eb', '#059669', '#d97706', '#dc2626', '#0f172a'];
      const barW = (1200 - 160) / colors.length;
      colors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(80 + idx * barW, 180, barW - 8, 220);
      });

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 76px sans-serif';
      ctx.fillText('iBooth Test Print', 600, 620);

      ctx.fillStyle = '#475569';
      ctx.font = '40px sans-serif';
      ctx.fillText(`Printer: ${printerSettings?.deviceName || 'System Default'}`, 600, 720);
      ctx.fillText(new Date().toLocaleString(), 600, 790);

      ctx.font = '32px sans-serif';
      ctx.fillText('If borders and colors look crisp, printing is ready.', 600, 920);

      const composed = applyBleedToCanvas(canvas, {
        includeBleed: exportSettings.includeBleed,
        bleedMm: exportSettings.bleed,
        ppi: exportSettings.ppi,
        bleedColor: exportSettings.bleedColor,
      });

      await window.electronAPI.print.printImage({
        imagePath: composed.canvas.toDataURL('image/png'),
        silent: Boolean(printerSettings?.enabled && printerSettings?.deviceName),
        deviceName: printerSettings?.enabled ? (printerSettings?.deviceName || '') : '',
        copies: 1,
        colorMode: exportSettings.colorMode,
        printerOptions:
          printerSettings?.enabled && printerSettings?.deviceName
            ? (printerSettings?.optionsByPrinter?.[printerSettings.deviceName] || {})
            : {}
      });
      showToast(t('toasts.printedSuccess'), 'success');
    } catch (err) {
      showToast(t('toasts.printFailed', { error: err?.message || err }), 'danger');
    } finally {
      setIsTestingPrint(false);
    }
  };

  const loadAvailableCameras = async (requestPermission = false) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    setIsLoadingCameras(true);
    try {
      if (requestPermission && navigator.mediaDevices.getUserMedia) {
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        tempStream.getTracks().forEach((t) => t.stop());
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      setAvailableCameras(videoDevices);
    } catch {
      // Ignore permission denial or missing camera hardware
    } finally {
      setIsLoadingCameras(false);
    }
  };

  useEffect(() => {
    loadAvailableCameras(false);
  }, []);

  useEffect(() => {
    if (isElectron() && window.electronAPI?.print?.getPrinters) {
      window.electronAPI.print.getPrinters().then(setAvailablePrinters).catch(() => { });
    }
    if (isElectron() && window.electronAPI?.kiosk?.get) {
      window.electronAPI.kiosk.get().then((active) => {
        const enabled = Boolean(active);
        setKioskEnabled(enabled);
        setIsKioskActive(enabled);
      }).catch(() => { });
    }
  }, [setIsKioskActive]);

  const handleToggleKioskMode = async () => {
    if (!isElectron() || !window.electronAPI?.kiosk?.set) return;
    setIsTogglingKiosk(true);
    try {
      const nextState = !kioskEnabled;
      const actualState = await window.electronAPI.kiosk.set(nextState);
      const enabled = Boolean(actualState);
      setKioskEnabled(enabled);
      setIsKioskActive(enabled);
      setKioskSettings({ ...kioskSettings, enabled });
      if (enabled) {
        const firstGate = getFirstKioskGate(kioskSettings);
        setKioskStep(firstGate);
        if (firstGate === 'active') {
          startKioskSessionTimer();
        } else {
          clearKioskSessionTimer();
        }
        navigate('/');
      } else {
        setKioskStep('none');
        clearKioskSessionTimer();
      }
    } catch {
      // Ignore IPC errors
    } finally {
      setIsTogglingKiosk(false);
    }
  };

  useEffect(() => {
    const deviceName = printerSettings?.deviceName;
    if (!isElectron() || !printerSettings?.enabled || !deviceName || !window.electronAPI?.print?.getPrinterOptions) {
      setPrinterOptionsList([]);
      setIsLoadingPrinterOptions(false);
      return;
    }

    let cancelled = false;
    setIsLoadingPrinterOptions(true);
    window.electronAPI.print
      .getPrinterOptions(deviceName)
      .then((opts) => {
        if (!cancelled) {
          setPrinterOptionsList(Array.isArray(opts) ? opts : []);
        }
      })
      .catch(() => {
        if (!cancelled) setPrinterOptionsList([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPrinterOptions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [printerSettings?.enabled, printerSettings?.deviceName]);

  const handlePrinterOptionChange = (optionKey, value) => {
    const deviceName = printerSettings?.deviceName;
    if (!deviceName) return;
    const existingByPrinter = printerSettings?.optionsByPrinter || {};
    const existingForPrinter = { ...(existingByPrinter[deviceName] || {}) };
    if (value) {
      existingForPrinter[optionKey] = value;
    } else {
      delete existingForPrinter[optionKey];
    }
    setPrinterSettings({
      ...printerSettings,
      optionsByPrinter: {
        ...existingByPrinter,
        [deviceName]: existingForPrinter,
      },
    });
  };

  const handleResetPrinterOptions = () => {
    const deviceName = printerSettings?.deviceName;
    if (!deviceName) return;
    const existingByPrinter = { ...(printerSettings?.optionsByPrinter || {}) };
    delete existingByPrinter[deviceName];
    setPrinterSettings({
      ...printerSettings,
      optionsByPrinter: existingByPrinter,
    });
  };

  const renderContent = () => {

    if (!isSettingsUnlocked) {
      return null;
    }

    return (
        <motion.div
          key="printer"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="profile-page profile-settings-page"
        >
          {/* Compact screen pill bar (visible when sidebar collapses <= 820px) */}
          <div className="hig-mobile-tabs" role="tablist" aria-label="Settings sections">
            {settingsCategories.map((tab) => {
              const Icon = tab.icon;
              const isActive = settingsSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`hig-mobile-tab-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => setSettingsSubTab(tab.id)}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {settingsSubTab === 'hardware' && (
          <HigSettingsPane>
            <HigSettingsHeader
              icon={<Printer size={20} />}
              title={t('settingsTabs.hardware')}
            />

            <HigSettingsSection
              title={t('settingsTabs.printerTitle')}
              footer={t('settingsTabs.printerDesc')}
            >
              <HigSettingsRow
                label={t('settingsTabs.enableAutoPrint')}
                htmlFor="printer-enabled"
              >
                <HigSwitch
                  id="printer-enabled"
                  checked={printerSettings?.enabled || false}
                  onChange={(checked) => setPrinterSettings({ ...printerSettings, enabled: checked })}
                />
              </HigSettingsRow>

              {printerSettings?.enabled && (
                <HigSettingsRow label={t('settingsTabs.selectPrinter')}>
                  <div className="hig-row-control--compact">
                    <Select
                      value={printerSettings?.deviceName || ''}
                      onChange={(e) => setPrinterSettings({ ...printerSettings, deviceName: e.target.value })}
                      style={{ width: '100%' }}
                    >
                      <option value="">-- Select a Printer --</option>
                      {availablePrinters.map((printer) => (
                        <option key={printer.name} value={printer.name}>
                          {printer.name} {printer.isDefault ? '(Default)' : ''}
                        </option>
                      ))}
                    </Select>
                  </div>
                </HigSettingsRow>
              )}

              {printerSettings?.enabled && printerSettings?.deviceName && (
                <HigSettingsRow
                  label={t('settingsTabs.driverOptions')}
                  stacked
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                    {Object.keys(printerSettings?.optionsByPrinter?.[printerSettings.deviceName] || {}).length > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleResetPrinterOptions}
                        >
                          {t('profile.resetDefaults')}
                        </Button>
                      </div>
                    )}
                    {isLoadingPrinterOptions ? (
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {t('settingsTabs.loadingOptions')}
                      </div>
                    ) : printerOptionsList.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
                        {printerOptionsList.map((opt) => {
                          const currentValue =
                            printerSettings?.optionsByPrinter?.[printerSettings.deviceName]?.[opt.key] || '';
                          const defaultChoice = opt.choices.find((c) => c.value === opt.defaultValue);
                          const defaultLabel = defaultChoice ? defaultChoice.label : opt.defaultValue;
                          return (
                            <div className="profile-field" key={opt.key} style={{ marginBottom: 0, minWidth: 0 }}>
                              <Label htmlFor={`printer-opt-${opt.key}`}>{opt.label}</Label>
                              <Select
                                id={`printer-opt-${opt.key}`}
                                value={currentValue}
                                onChange={(e) => handlePrinterOptionChange(opt.key, e.target.value)}
                                style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}
                              >
                                <option value="">
                                  {defaultLabel ? `Default (${defaultLabel})` : 'Printer Default'}
                                </option>
                                {opt.choices.map((choice) => (
                                  <option key={choice.value} value={choice.value}>
                                    {choice.label}
                                  </option>
                                ))}
                              </Select>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {t('settingsTabs.noDriverOptions')}
                      </div>
                    )}
                  </div>
                </HigSettingsRow>
              )}

              <HigSettingsRow label={t('settingsTabs.testPrint')}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleTestPrint}
                  disabled={isTestingPrint}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Printer size={14} />
                  {isTestingPrint ? t('settingsTabs.testingPrint') : t('settingsTabs.testPrint')}
                </Button>
              </HigSettingsRow>
            </HigSettingsSection>

            <HigSettingsSection
              title={t('settingsTabs.cameraTitle')}
              footer={t('settingsTabs.cameraDesc')}
            >
              <HigSettingsRow
                label={t('settingsTabs.selectCamera')}
                htmlFor="default-camera-select"
                description={
                  availableCameras.length > 0 && availableCameras.every((cam) => !cam.label)
                    ? t('settingsTabs.cameraPermissionHint')
                    : undefined
                }
              >
                <div className="hig-row-control--compact">
                  <Select
                    id="default-camera-select"
                    value={cameraSettings?.deviceId || ''}
                    onChange={(e) => {
                      const deviceId = e.target.value;
                      const matched = availableCameras.find((cam) => cam.deviceId === deviceId);
                      if (isTestingCamera) stopCameraTest();
                      setCameraTestError('');
                      setCameraSettings({
                        deviceId,
                        deviceLabel: matched?.label || ''
                      });
                    }}
                    style={{ width: '100%' }}
                  >
                    <option value="">{t('settingsTabs.systemDefaultCam')}</option>
                    {cameraSettings?.deviceId &&
                      !availableCameras.some((cam) => cam.deviceId === cameraSettings.deviceId) && (
                        <option value={cameraSettings.deviceId}>
                          {cameraSettings.deviceLabel || 'Saved Camera'} (Unavailable)
                        </option>
                      )}
                    {availableCameras.map((cam, index) => (
                      <option key={cam.deviceId || index} value={cam.deviceId}>
                        {cam.label || `Camera ${index + 1}`}
                      </option>
                    ))}
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow
                label={t('settingsTabs.testCamera')}
                description={cameraTestError ? <span style={{ color: '#dc2626' }}>{cameraTestError}</span> : undefined}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => loadAvailableCameras(true)}
                    disabled={isLoadingCameras}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <RefreshCw size={14} />
                    {isLoadingCameras ? t('settingsTabs.refreshing') : t('settingsTabs.refreshCameras')}
                  </Button>
                  <Button
                    variant={isTestingCamera ? 'danger' : 'secondary'}
                    size="sm"
                    onClick={handleToggleCameraTest}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Camera size={14} />
                    {isTestingCamera ? t('settingsTabs.stopCameraTest') : t('settingsTabs.testCamera')}
                  </Button>
                </div>
              </HigSettingsRow>

              {isTestingCamera && (
                <HigSettingsRow stacked>
                  <div
                    style={{
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: '1px solid var(--border)',
                      background: '#0f172a',
                      maxWidth: '480px',
                      aspectRatio: '16 / 9'
                    }}
                  >
                    <video
                      ref={cameraTestVideoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: 'block' }}
                    />
                  </div>
                </HigSettingsRow>
              )}
            </HigSettingsSection>

            <HigSettingsSection
              title={t('settingsTabs.exportTitle')}
              action={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setExportSettings({ ...DEFAULT_EXPORT_SETTINGS })}
                >
                  {t('profile.resetDefaults')}
                </Button>
              }
              footer={exportSettings?.includeBleed ? t('profile.bleedLongHint') : t('settingsTabs.exportDesc')}
            >
              <HigSettingsRow label="Format" htmlFor="export-default-format">
                <div className="hig-row-control--compact">
                  <Select
                    id="export-default-format"
                    value={exportSettings?.format || 'png'}
                    onChange={(e) => setExportSettings({ ...exportSettings, format: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPEG</option>
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow label="Quality (PPI)" htmlFor="export-default-ppi">
                <div className="hig-row-control--compact">
                  <Select
                    id="export-default-ppi"
                    value={exportSettings?.ppi || 300}
                    onChange={(e) => setExportSettings({ ...exportSettings, ppi: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  >
                    <option value={150}>150 PPI</option>
                    <option value={300}>300 PPI</option>
                    <option value={600}>600 PPI</option>
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow label="Color Mode" htmlFor="export-default-colormode">
                <div className="hig-row-control--compact">
                  <Select
                    id="export-default-colormode"
                    value={exportSettings?.colorMode || 'rgb'}
                    onChange={(e) => setExportSettings({ ...exportSettings, colorMode: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    <option value="rgb">RGB (Digital)</option>
                    <option value="cmyk">CMYK (Print)</option>
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow
                label="Include Print Bleed by Default"
                htmlFor="export-default-bleed-enabled"
              >
                <HigSwitch
                  id="export-default-bleed-enabled"
                  checked={Boolean(exportSettings?.includeBleed)}
                  onChange={(checked) => setExportSettings({ ...exportSettings, includeBleed: checked })}
                />
              </HigSettingsRow>

              {exportSettings?.includeBleed && (
                <>
                  <HigSettingsRow label={t('preview.bleedMm')} htmlFor="export-default-bleed-mm">
                    <div className="hig-row-control--number">
                      <Input
                        id="export-default-bleed-mm"
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        value={exportSettings?.bleed ?? 2}
                        onChange={(e) => setExportSettings({ ...exportSettings, bleed: Math.max(0, Number(e.target.value) || 0) })}
                      />
                    </div>
                  </HigSettingsRow>
                  <HigSettingsRow label={t('preview.bleedColor')} htmlFor="export-default-bleed-color">
                    <div className="hig-row-control--color">
                      <input
                        id="export-default-bleed-color"
                        type="color"
                        className="hig-color-swatch"
                        value={exportSettings?.bleedColor || '#ffffff'}
                        onChange={(e) => setExportSettings({ ...exportSettings, bleedColor: e.target.value })}
                      />
                      <Input
                        type="text"
                        value={exportSettings?.bleedColor || '#ffffff'}
                        onChange={(e) => setExportSettings({ ...exportSettings, bleedColor: e.target.value })}
                        style={{ flex: 1, minWidth: 0 }}
                      />
                    </div>
                  </HigSettingsRow>
                </>
              )}
            </HigSettingsSection>

          </HigSettingsPane>
          )}

          {settingsSubTab === 'updates' && (
          <HigSettingsPane>
            <HigSettingsHeader
              icon={<Download size={20} />}
              title={t('update.paneTitle')}
            />

            <HigSettingsSection
              title={t('update.checkSectionTitle')}
              footer={t('update.settingsDesc')}
            >
              <HigSettingsRow
                label={t('update.checkButton')}
                description={t('update.currentVersion', { version: packageJson.version })}
              >
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => window.dispatchEvent(new Event('ibooth:check-update'))}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <RefreshCw size={14} />
                  {t('update.checkButton')}
                </Button>
              </HigSettingsRow>
            </HigSettingsSection>

            <HigSettingsSection
              title={t('update.changelogTitle')}
              footer={t('update.changelogDesc')}
            >
              {selectedChangelog ? (
                <>
                  <HigSettingsRow label={t('update.versionLabel')} htmlFor="settings-changelog-version">
                    <Select
                      value={selectedChangelog.key}
                      onChange={(e) => setSelectedChangelogKey(e.target.value)}
                    >
                      {changelogReleases.map((release) => (
                        <option key={release.key} value={release.key}>{release.label}</option>
                      ))}
                    </Select>
                  </HigSettingsRow>
                  <div style={{ padding: '16px 18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>
                        {selectedChangelog.version}{selectedChangelog.title && selectedChangelog.title !== selectedChangelog.version ? ` — ${selectedChangelog.title}` : ''}
                      </h4>
                      {selectedChangelog.date && (
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{selectedChangelog.date}</span>
                      )}
                    </div>
                    {selectedChangelog.items.length > 0 && (
                      <ul style={{ margin: '10px 0 0', paddingLeft: '20px', fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                        {selectedChangelog.items.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ padding: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {t('update.noChangelog')}
                </div>
              )}
            </HigSettingsSection>
          </HigSettingsPane>
          )}

          {settingsSubTab === 'kiosk' && (
          <HigSettingsPane>
            <HigSettingsHeader
              icon={kioskEnabled ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
              title={t('settingsTabs.kiosk')}
            />

            <HigSettingsSection
              title={t('settingsTabs.kioskTitle')}
              footer={t('settingsTabs.shortcutHint')}
            >
              <HigSettingsRow
                label={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span>{t('settingsTabs.status')}</span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: kioskEnabled ? 'var(--accent-soft)' : 'var(--panel-2)',
                        color: kioskEnabled ? 'var(--accent)' : 'var(--muted)'
                      }}
                    >
                      {kioskEnabled ? t('settingsTabs.statusActive') : t('settingsTabs.statusOff')}
                    </span>
                  </span>
                }
                description={t('settingsTabs.kioskDesc')}
              >
                <Button
                  variant={kioskEnabled ? 'danger' : 'primary'}
                  size="sm"
                  onClick={handleToggleKioskMode}
                  disabled={isTogglingKiosk}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {kioskEnabled ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  {isTogglingKiosk
                    ? t('settingsTabs.updating')
                    : kioskEnabled
                      ? t('settingsTabs.exitKiosk')
                      : t('settingsTabs.enterKiosk')}
                </Button>
              </HigSettingsRow>

              {kioskEnabled && kioskStep === 'active' && (
                <HigSettingsRow label={t('settingsTabs.activeSessionControls')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        extendKioskSessionTimer(2);
                        useStore.getState().showToast(t('toasts.kioskAdded2m'), 'success');
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Clock size={14} /> {t('settingsTabs.add2Min')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        resetKioskSessionToStart();
                        navigate('/', { replace: true });
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <RotateCcw size={14} /> {t('settingsTabs.resetToWelcome')}
                    </Button>
                  </div>
                </HigSettingsRow>
              )}
            </HigSettingsSection>

            <HigSettingsSection
              title={t('settingsTabs.sessionTitle')}
              footer={t('settingsTabs.sessionDesc')}
            >
              <HigSettingsRow
                label={t('settingsTabs.sessionTimer')}
                description={t('settingsTabs.sessionTimerHint')}
                htmlFor="kiosk-session-duration"
              >
                <div className="hig-row-control--number">
                  <Input
                    id="kiosk-session-duration"
                    type="number"
                    min={0}
                    max={180}
                    value={kioskSettings?.sessionDurationMinutes ?? 10}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, sessionDurationMinutes: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow
                label={t('settingsTabs.maxPrintCopies')}
                description={t('settingsTabs.maxPrintCopiesHint')}
                htmlFor="kiosk-max-print-copies"
              >
                <div className="hig-row-control--number">
                  <Input
                    id="kiosk-max-print-copies"
                    type="number"
                    min={0}
                    max={99}
                    value={kioskSettings?.maxPrintCopies ?? 0}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, maxPrintCopies: Math.max(0, Math.min(99, Number(e.target.value) || 0)) })}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow
                icon={<FileText size={15} />}
                label="Require Terms & Privacy Acceptance"
                htmlFor="kiosk-terms-enabled"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsPreviewingTerms(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Eye size={14} /> Preview T&amp;C
                  </Button>
                  <HigSwitch
                    id="kiosk-terms-enabled"
                    checked={Boolean(kioskSettings?.termsEnabled)}
                    onChange={(checked) => setKioskSettings({ ...kioskSettings, termsEnabled: checked })}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label="Screen Title" htmlFor="kiosk-terms-title">
                <div className="hig-row-control--compact">
                  <Input
                    id="kiosk-terms-title"
                    type="text"
                    value={kioskSettings?.termsTitle ?? ''}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, termsTitle: e.target.value })}
                    placeholder="Terms & Privacy"
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow
                label="Custom Terms & Privacy Markdown (optional)"
                htmlFor="kiosk-terms-custom"
                stacked
              >
                <textarea
                  id="kiosk-terms-custom"
                  rows={4}
                  value={kioskSettings?.customTermsMarkdown ?? ''}
                  onChange={(e) => setKioskSettings({ ...kioskSettings, customTermsMarkdown: e.target.value })}
                  placeholder="Leave empty to use the built-in iBooth Terms of Service & Privacy Policy."
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
              </HigSettingsRow>
            </HigSettingsSection>

            {[
              {
                groupTitle: t('settingsTabs.kioskGroupAccess'),
                items: [
                  { key: 'disableLogin', label: t('settingsTabs.disableLogin'), desc: t('settingsTabs.disableLoginDesc') },
                  { key: 'disableEditing', label: t('settingsTabs.disableEditing'), desc: t('settingsTabs.disableEditingDesc') },
                  { key: 'disableLanguageSwitch', label: t('settingsTabs.disableLanguageSwitch'), desc: t('settingsTabs.disableLanguageSwitchDesc') },
                  { key: 'disableThemeSwitch', label: t('settingsTabs.disableThemeSwitch'), desc: t('settingsTabs.disableThemeSwitchDesc') },
                  { key: 'disableTutorial', label: t('settingsTabs.disableTutorial'), desc: t('settingsTabs.disableTutorialDesc') }
                ]
              },
              {
                groupTitle: t('settingsTabs.kioskGroupCatalog'),
                items: [
                  { key: 'disableCloudTemplates', label: t('settingsTabs.disableCloudTemplates'), desc: t('settingsTabs.disableCloudTemplatesDesc') },
                  { key: 'disableCatalogFilters', label: t('settingsTabs.disableCatalogFilters'), desc: t('settingsTabs.disableCatalogFiltersDesc') },
                  { key: 'disableTemplateSocial', label: t('settingsTabs.disableTemplateSocial'), desc: t('settingsTabs.disableTemplateSocialDesc') },
                  { key: 'allowBackToCatalog', label: t('settingsTabs.allowBackToCatalog'), desc: t('settingsTabs.allowBackToCatalogDesc') }
                ]
              },
              {
                groupTitle: t('settingsTabs.kioskGroupBooth'),
                items: [
                  { key: 'disableCameraSelect', label: t('settingsTabs.disableCameraSelect'), desc: t('settingsTabs.disableCameraSelectDesc') },
                  { key: 'disableEffects', label: t('settingsTabs.disableEffects'), desc: t('settingsTabs.disableEffectsDesc') },
                  { key: 'disableRetake', label: t('settingsTabs.disableRetake'), desc: t('settingsTabs.disableRetakeDesc') },
                  { key: 'disableMirrorToggle', label: t('settingsTabs.disableMirrorToggle'), desc: t('settingsTabs.disableMirrorToggleDesc') },
                  { key: 'disableTimerControl', label: t('settingsTabs.disableTimerControl'), desc: t('settingsTabs.disableTimerControlDesc') },
                  { key: 'disableAutoMode', label: t('settingsTabs.disableAutoMode'), desc: t('settingsTabs.disableAutoModeDesc') }
                ]
              },
              {
                groupTitle: t('settingsTabs.kioskGroupPreview'),
                items: [
                  { key: 'disablePrinting', label: t('settingsTabs.disablePrinting'), desc: t('settingsTabs.disablePrintingDesc') },
                  { key: 'disableQrShare', label: t('settingsTabs.disableQrShare'), desc: t('settingsTabs.disableQrShareDesc') },
                  { key: 'allowDirectDownload', label: t('settingsTabs.allowDirectDownload'), desc: t('settingsTabs.allowDirectDownloadDesc') },
                  { key: 'disableLiveOutputs', label: t('settingsTabs.disableLiveOutputs'), desc: t('settingsTabs.disableLiveOutputsDesc') },
                  { key: 'disableBackToBooth', label: t('settingsTabs.disableBackToBooth'), desc: t('settingsTabs.disableBackToBoothDesc') }
                ]
              }
            ].map((group, groupIndex) => (
              <HigSettingsSection
                key={group.groupTitle}
                title={group.groupTitle}
                action={
                  groupIndex === 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setKioskSettings({
                        ...kioskSettings,
                        disableEditing: DEFAULT_KIOSK_SETTINGS.disableEditing,
                        disableLogin: DEFAULT_KIOSK_SETTINGS.disableLogin,
                        disableLanguageSwitch: DEFAULT_KIOSK_SETTINGS.disableLanguageSwitch,
                        disableThemeSwitch: DEFAULT_KIOSK_SETTINGS.disableThemeSwitch,
                        disableTutorial: DEFAULT_KIOSK_SETTINGS.disableTutorial,
                        disableCloudTemplates: DEFAULT_KIOSK_SETTINGS.disableCloudTemplates,
                        disableCatalogFilters: DEFAULT_KIOSK_SETTINGS.disableCatalogFilters,
                        disableTemplateSocial: DEFAULT_KIOSK_SETTINGS.disableTemplateSocial,
                        allowBackToCatalog: DEFAULT_KIOSK_SETTINGS.allowBackToCatalog,
                        disableCameraSelect: DEFAULT_KIOSK_SETTINGS.disableCameraSelect,
                        disableEffects: DEFAULT_KIOSK_SETTINGS.disableEffects,
                        disableRetake: DEFAULT_KIOSK_SETTINGS.disableRetake,
                        disableMirrorToggle: DEFAULT_KIOSK_SETTINGS.disableMirrorToggle,
                        disableTimerControl: DEFAULT_KIOSK_SETTINGS.disableTimerControl,
                        disableAutoMode: DEFAULT_KIOSK_SETTINGS.disableAutoMode,
                        disablePrinting: DEFAULT_KIOSK_SETTINGS.disablePrinting,
                        disableQrShare: DEFAULT_KIOSK_SETTINGS.disableQrShare,
                        allowDirectDownload: DEFAULT_KIOSK_SETTINGS.allowDirectDownload,
                        disableLiveOutputs: DEFAULT_KIOSK_SETTINGS.disableLiveOutputs,
                        disableBackToBooth: DEFAULT_KIOSK_SETTINGS.disableBackToBooth
                      })}
                    >
                      {t('settingsTabs.resetDefaults')}
                    </Button>
                  ) : undefined
                }
                footer={groupIndex === 0 ? t('settingsTabs.kioskControlsDesc') : undefined}
              >
                {group.items.map((item) => {
                  const inputId = `kiosk-toggle-${item.key}`;
                  return (
                    <HigSettingsRow
                      key={item.key}
                      label={item.label}
                      description={item.desc}
                      htmlFor={inputId}
                    >
                      <HigSwitch
                        id={inputId}
                        checked={Boolean(kioskSettings?.[item.key])}
                        onChange={(checked) => setKioskSettings({ ...kioskSettings, [item.key]: checked })}
                      />
                    </HigSettingsRow>
                  );
                })}
              </HigSettingsSection>
            ))}
          </HigSettingsPane>
          )}

          {settingsSubTab === 'payment' && <KioskTenantSettings />}

          {settingsSubTab === 'branding' && (
          <HigSettingsPane>
            <HigSettingsHeader
              icon={<Palette size={20} />}
              title={t('settingsTabs.branding')}
            />

            <HigSettingsSection
              title={t('settingsTabs.welcomeTitle')}
              action={
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setKioskSettings({
                      ...kioskSettings,
                      welcomeTitle: DEFAULT_KIOSK_SETTINGS.welcomeTitle,
                      welcomeSubtitle: DEFAULT_KIOSK_SETTINGS.welcomeSubtitle,
                      welcomeButtonText: DEFAULT_KIOSK_SETTINGS.welcomeButtonText,
                      welcomeLogoUrl: DEFAULT_KIOSK_SETTINGS.welcomeLogoUrl,
                      welcomeBackgroundType: DEFAULT_KIOSK_SETTINGS.welcomeBackgroundType,
                      welcomeBackgroundColor: DEFAULT_KIOSK_SETTINGS.welcomeBackgroundColor,
                      welcomeBackgroundImage: DEFAULT_KIOSK_SETTINGS.welcomeBackgroundImage,
                      welcomeAccentColor: DEFAULT_KIOSK_SETTINGS.welcomeAccentColor,
                      mainUiAccentColor: DEFAULT_KIOSK_SETTINGS.welcomeAccentColor,
                      welcomeTextColor: DEFAULT_KIOSK_SETTINGS.welcomeTextColor,
                      welcomeOverlayOpacity: DEFAULT_KIOSK_SETTINGS.welcomeOverlayOpacity
                    })}
                  >
                    {t('settingsTabs.resetDefaults')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsPreviewingWelcome(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Eye size={14} /> {t('settingsTabs.preview')}
                  </Button>
                </div>
              }
              footer={t('settingsTabs.welcomeDesc')}
            >
              <HigSettingsRow label={t('settingsTabs.enableWelcome')} htmlFor="kiosk-welcome-enabled">
                <HigSwitch
                  id="kiosk-welcome-enabled"
                  checked={Boolean(kioskSettings?.welcomeEnabled)}
                  onChange={(checked) => setKioskSettings({ ...kioskSettings, welcomeEnabled: checked })}
                />
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.title')} htmlFor="kiosk-welcome-title">
                <div className="hig-row-control--compact">
                  <Input
                    id="kiosk-welcome-title"
                    type="text"
                    value={kioskSettings?.welcomeTitle ?? ''}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeTitle: e.target.value })}
                    placeholder="Welcome to the Photobooth"
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.subtitle')} htmlFor="kiosk-welcome-subtitle">
                <div className="hig-row-control--compact">
                  <Input
                    id="kiosk-welcome-subtitle"
                    type="text"
                    value={kioskSettings?.welcomeSubtitle ?? ''}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeSubtitle: e.target.value })}
                    placeholder="Tap anywhere to start your photo session"
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.buttonText')} htmlFor="kiosk-welcome-button-text">
                <div className="hig-row-control--compact">
                  <Input
                    id="kiosk-welcome-button-text"
                    type="text"
                    value={kioskSettings?.welcomeButtonText ?? ''}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeButtonText: e.target.value })}
                    placeholder="Start Photo Session"
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.customLogo')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    <Upload size={14} /> {t('settingsTabs.uploadLogo')}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleKioskImageUpload(e, 'welcomeLogoUrl')}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {kioskSettings?.welcomeLogoUrl && (
                    <>
                      <img
                        src={kioskSettings.welcomeLogoUrl}
                        alt="Logo preview"
                        style={{ height: 32, width: 'auto', maxWidth: 80, objectFit: 'contain', borderRadius: 4, border: '1px solid var(--border)', padding: 2 }}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setKioskSettings({ ...kioskSettings, welcomeLogoUrl: '' })}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.bgType')} htmlFor="kiosk-welcome-bg-type">
                <div className="hig-row-control--compact">
                  <Select
                    id="kiosk-welcome-bg-type"
                    value={kioskSettings?.welcomeBackgroundType || 'color'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeBackgroundType: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    <option value="color">{t('settingsTabs.solidColor')}</option>
                    <option value="image">{t('settingsTabs.customImage')}</option>
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.bgColor')} htmlFor="kiosk-welcome-bg-color">
                <div className="hig-row-control--color">
                  <input
                    id="kiosk-welcome-bg-color"
                    type="color"
                    className="hig-color-swatch"
                    value={kioskSettings?.welcomeBackgroundColor || '#0f172a'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeBackgroundColor: e.target.value })}
                  />
                  <Input
                    type="text"
                    value={kioskSettings?.welcomeBackgroundColor || '#0f172a'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeBackgroundColor: e.target.value })}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.accentColor')} htmlFor="kiosk-welcome-accent">
                <div className="hig-row-control--color">
                  <input
                    id="kiosk-welcome-accent"
                    type="color"
                    className="hig-color-swatch"
                    value={kioskSettings?.welcomeAccentColor || '#6d28d9'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeAccentColor: e.target.value, mainUiAccentColor: e.target.value })}
                  />
                  <Input
                    type="text"
                    value={kioskSettings?.welcomeAccentColor || '#6d28d9'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeAccentColor: e.target.value, mainUiAccentColor: e.target.value })}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.textColor')} htmlFor="kiosk-welcome-text-color">
                <div className="hig-row-control--color">
                  <input
                    id="kiosk-welcome-text-color"
                    type="color"
                    className="hig-color-swatch"
                    value={kioskSettings?.welcomeTextColor || '#ffffff'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeTextColor: e.target.value })}
                  />
                  <Input
                    type="text"
                    value={kioskSettings?.welcomeTextColor || '#ffffff'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeTextColor: e.target.value })}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                </div>
              </HigSettingsRow>

              {kioskSettings?.welcomeBackgroundType === 'image' && (
                <>
                  <HigSettingsRow label={t('settingsTabs.bgImage')}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                          background: 'var(--bg)',
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                      >
                        <Upload size={14} /> {t('settingsTabs.uploadImage')}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleKioskImageUpload(e, 'welcomeBackgroundImage')}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {kioskSettings?.welcomeBackgroundImage && (
                        <>
                          <img
                            src={kioskSettings.welcomeBackgroundImage}
                            alt="Background preview"
                            style={{ height: 36, width: 56, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setKioskSettings({ ...kioskSettings, welcomeBackgroundImage: '' })}
                          >
                            Remove
                          </Button>
                        </>
                      )}
                    </div>
                  </HigSettingsRow>

                  <HigSettingsRow
                    label={`Overlay Darkness (${Math.round((kioskSettings?.welcomeOverlayOpacity ?? 0.45) * 100)}%)`}
                    htmlFor="kiosk-welcome-overlay"
                  >
                    <div className="hig-row-control--compact">
                      <input
                        id="kiosk-welcome-overlay"
                        type="range"
                        min={0}
                        max={0.85}
                        step={0.05}
                        value={kioskSettings?.welcomeOverlayOpacity ?? 0.45}
                        onChange={(e) => setKioskSettings({ ...kioskSettings, welcomeOverlayOpacity: Number(e.target.value) })}
                        style={{ width: '100%' }}
                      />
                    </div>
                  </HigSettingsRow>
                </>
              )}
            </HigSettingsSection>

            <HigSettingsSection
              title={t('settingsTabs.brandingTitle')}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setKioskSettings({
                    ...kioskSettings,
                    mainUiBrandName: DEFAULT_KIOSK_SETTINGS.mainUiBrandName,
                    mainUiLogoUrl: DEFAULT_KIOSK_SETTINGS.mainUiLogoUrl,
                    mainUiTheme: DEFAULT_KIOSK_SETTINGS.mainUiTheme
                  })}
                >
                  {t('settingsTabs.resetDefaults')}
                </Button>
              }
              footer={t('settingsTabs.brandingDesc')}
            >
              <HigSettingsRow label={t('settingsTabs.brandNameOverride')} htmlFor="kiosk-main-brand-name">
                <div className="hig-row-control--compact">
                  <Input
                    id="kiosk-main-brand-name"
                    type="text"
                    value={kioskSettings?.mainUiBrandName ?? ''}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, mainUiBrandName: e.target.value })}
                    placeholder={t('settingsTabs.brandNamePlaceholder')}
                  />
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.themeOverride')} htmlFor="kiosk-main-theme">
                <div className="hig-row-control--compact">
                  <Select
                    id="kiosk-main-theme"
                    value={kioskSettings?.mainUiTheme || 'inherit'}
                    onChange={(e) => setKioskSettings({ ...kioskSettings, mainUiTheme: e.target.value })}
                    style={{ width: '100%' }}
                  >
                    <option value="inherit">{t('settingsTabs.useAppTheme')}</option>
                    <option value="light">{t('settingsTabs.forceLight')}</option>
                    <option value="dark">{t('settingsTabs.forceDark')}</option>
                  </Select>
                </div>
              </HigSettingsRow>

              <HigSettingsRow label={t('settingsTabs.topbarLogoOverride')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    <Upload size={14} /> Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleKioskImageUpload(e, 'mainUiLogoUrl')}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {kioskSettings?.mainUiLogoUrl && (
                    <>
                      <img
                        src={kioskSettings.mainUiLogoUrl}
                        alt="Topbar logo preview"
                        style={{ height: 32, width: 'auto', maxWidth: 80, objectFit: 'contain', borderRadius: 4, border: '1px solid var(--border)', padding: 2 }}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setKioskSettings({ ...kioskSettings, mainUiLogoUrl: '' })}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </HigSettingsRow>

            </HigSettingsSection>
          </HigSettingsPane>
          )}

          {settingsSubTab === 'security' && (
          <HigSettingsPane>
            <HigSettingsHeader
              icon={<Key size={20} />}
              title={t('settingsTabs.security')}
            />

            <form onSubmit={handleChangePinSubmit}>
              <HigSettingsSection
                title={t('profile.pinLockTitle')}
                footer={t('profile.pinLockDesc')}
              >
                <HigSettingsRow label={t('profile.currentPin')} htmlFor="settings-pin-current">
                  <div className="hig-row-control--compact">
                    <Input
                      id="settings-pin-current"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={PIN_LENGTH}
                      placeholder={t('profile.enterCurrentPin')}
                      value={currentPin}
                      onChange={(e) => {
                        setCurrentPin(e.target.value.replace(/\D/g, ''));
                        if (changePinStatus) setChangePinStatus(null);
                      }}
                    />
                  </div>
                </HigSettingsRow>

                <HigSettingsRow label={t('profile.newPin')} htmlFor="settings-pin-new">
                  <div className="hig-row-control--compact">
                    <Input
                      id="settings-pin-new"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={PIN_LENGTH}
                      placeholder={t('profile.enterNewPin')}
                      value={newPin}
                      onChange={(e) => {
                        setNewPin(e.target.value.replace(/\D/g, ''));
                        if (changePinStatus) setChangePinStatus(null);
                      }}
                    />
                  </div>
                </HigSettingsRow>

                <HigSettingsRow label={t('profile.confirmNewPin')} htmlFor="settings-pin-confirm">
                  <div className="hig-row-control--compact">
                    <Input
                      id="settings-pin-confirm"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={PIN_LENGTH}
                      placeholder={t('profile.reenterNewPin')}
                      value={confirmNewPin}
                      onChange={(e) => {
                        setConfirmNewPin(e.target.value.replace(/\D/g, ''));
                        if (changePinStatus) setChangePinStatus(null);
                      }}
                    />
                  </div>
                </HigSettingsRow>

                {changePinStatus && (
                  <HigSettingsRow stacked>
                    <div className={`status-banner ${changePinStatus.type}`}>
                      {changePinStatus.message}
                    </div>
                  </HigSettingsRow>
                )}

                <HigSettingsRow>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', width: '100%' }}>
                    <Button type="button" variant="secondary" onClick={handleLockSettings}>
                      <Lock size={14} style={{ marginRight: '6px' }} /> {t('profile.lockNow')}
                    </Button>
                    <Button type="submit" variant="primary" disabled={isChangingPin || !currentPin || newPin.length < PIN_LENGTH}>
                      {isChangingPin ? 'Updating...' : 'Change PIN'}
                    </Button>
                  </div>
                </HigSettingsRow>
              </HigSettingsSection>
            </form>
          </HigSettingsPane>
          )}
        </motion.div>
    );
  };

  return (
    <AppShell
      title={t('common.settings')}
      showBackButton={true}
      onBack={() => navigate('/')}
      menu={menu}
      statusBar={<button onClick={() => setShowAboutModal(true)} style={{ background: 'transparent', border: 'none', color: 'inherit', padding: 0, cursor: 'pointer', boxShadow: 'none', minHeight: 'auto', minWidth: 'auto', fontFamily: 'inherit', fontSize: 'inherit' }}>iBooth v{packageJson.version}</button>}
      statusBarRight={<div>Part of <a href="https://arwndoprtma.space" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>arwndoprtma.space</a></div>}
    >
      <main className="editor-layout profile-layout hig-settings-split">
        <Sidebar className="hig-settings-sidebar">
          <SidebarHeader
            title={t('common.settings')}
            description={t('profile.settingsDescLocal')}
          />
          <SidebarGroup title={t('profile.groupSettings')}>
            {settingsCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <SidebarItem
                  key={cat.id}
                  icon={<Icon size={20} />}
                  title={cat.label}
                  size="lg"
                  active={settingsSubTab === cat.id}
                  onClick={() => setSettingsSubTab(cat.id)}
                />
              );
            })}
          </SidebarGroup>
        </Sidebar>

        <section className="workspace catalog-workspace" style={{ padding: '32px', overflowY: 'auto', flex: 1, position: 'relative' }}>
          <AnimatePresence mode="wait">
            {renderContent()}
          </AnimatePresence>
        </section>
      </main>

      {showAboutModal && <AboutModal onClose={() => setShowAboutModal(false)} />}

      <AnimatePresence>
        {!isSettingsUnlocked && (
          <PinLockOverlay
            mode={hasPinConfigured ? 'unlock' : 'setup'}
            pinLength={getSettingsPinLength()}
            onVerify={handleVerifyPin}
            onSetup={handleSetupPin}
            onCancel={hasPinConfigured ? () => navigate('/') : null}
          />
        )}
      </AnimatePresence>
      <KioskWelcomeScreen
        isOpen={isPreviewingWelcome}
        isPreview
        settings={kioskSettings}
        onStart={() => setIsPreviewingWelcome(false)}
      />
      <KioskTermsScreen
        isOpen={isPreviewingTerms}
        isPreview
        settings={kioskSettings}
        onAccept={() => setIsPreviewingTerms(false)}
        onBack={() => setIsPreviewingTerms(false)}
      />
      <KioskPaymentScreen
        isOpen={isPreviewingPayment}
        isPreview
        settings={kioskSettings}
        onPaid={() => setIsPreviewingPayment(false)}
        onCancel={() => setIsPreviewingPayment(false)}
      />
    </AppShell>
  );
}
