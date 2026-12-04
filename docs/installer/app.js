(() => {
  "use strict";

  const MAP_SOURCES = [
    { val: 0, label: "0 – Aus (NONE)" },
    { val: 1, label: "1 – LIGHT_IN (Schalter/Ziel)" },
    { val: 2, label: "2 – LIGHT_OUT (inkl. Strobe)" },
    { val: 3, label: "3 – BRAKE_IN" },
    { val: 4, label: "4 – BRAKE_OUT" },
    { val: 5, label: "5 – TURN_L_IN" },
    { val: 6, label: "6 – TURN_L_OUT (Blinktakt)" },
    { val: 7, label: "7 – TURN_R_IN" },
    { val: 8, label: "8 – TURN_R_OUT (Blinktakt)" },
    { val: 9, label: "9 – DDM_IN" },
    { val: 10, label: "10 – AMBILIGHT (Display P01)" },
  ];

  const GPIO_FIELDS = [
    { key: "pinInLights", labelDe: "Fahrlicht (In)", labelEn: "Headlight (In)" },
    { key: "pinOutLights", labelDe: "Fahrlicht (Out)", labelEn: "Headlight (Out)" },
    { key: "pinInBrake", labelDe: "Bremslicht (In)", labelEn: "Brake (In)" },
    { key: "pinOutBrake", labelDe: "Bremslicht (Out)", labelEn: "Brake (Out)" },
    { key: "pinInTurnL", labelDe: "Blinker Links (In)", labelEn: "Turn Left (In)" },
    { key: "pinOutTurnL", labelDe: "Blinker Links (Out)", labelEn: "Turn Left (Out)" },
    { key: "pinInTurnR", labelDe: "Blinker Rechts (In)", labelEn: "Turn Right (In)" },
    { key: "pinOutTurnR", labelDe: "Blinker Rechts (Out)", labelEn: "Turn Right (Out)" },
    { key: "pinInDdm", labelDe: "DDM (In)", labelEn: "DDM (In)" },
    { key: "pinOutDdm", labelDe: "DDM (Out)", labelEn: "DDM (Out)" },
    { key: "pinExt1", labelDe: "EXT1 (Out)", labelEn: "EXT1 (Out)" },
    { key: "pinExt2", labelDe: "EXT2 (Out)", labelEn: "EXT2 (Out)" },
    { key: "pinLedStat", labelDe: "Status WS2812B-LED", labelEn: "Status WS2812B LED" },
    { key: "canRxPin", labelDe: "CAN RX", labelEn: "CAN RX", activeWhen: (c) => Boolean(c.canEnabled) },
    { key: "canTxPin", labelDe: "CAN TX", labelEn: "CAN TX", activeWhen: (c) => Boolean(c.canEnabled) },
  ];

  const CRITICAL_SYSTEM_PINS = {
    19: { de: "USB-CDC D-", en: "USB-CDC D-" },
    20: { de: "USB-CDC D+", en: "USB-CDC D+" },
    26: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    27: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    28: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    29: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    30: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    31: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
    32: { de: "Internes Flash / PSRAM SPI", en: "Internal Flash / PSRAM SPI" },
  };

  const WARN_PINS = {
    0:  { de: "Strapping-/Boot-Pin (GPIO 0)", en: "Strapping/Boot pin (GPIO 0)" },
    1:  { de: "WLED_RX (UART1 Standard-Pin)", en: "WLED_RX (UART1 default pin)" },
    2:  { de: "WLED_TX (UART1 Standard-Pin)", en: "WLED_TX (UART1 default pin)" },
    3:  { de: "Strapping-/JTAG-Pin (GPIO 3)", en: "Strapping/JTAG pin (GPIO 3)" },
    14: { de: "LED_SW (WLED Power-MOSFET auf PCB)", en: "LED_SW (WLED power MOSFET on PCB)" },
    45: { de: "Strapping-Pin (VDD_SPI, GPIO 45)", en: "Strapping pin (VDD_SPI, GPIO 45)" },
    46: { de: "Strapping-/Boot-Pin (GPIO 46)", en: "Strapping/Boot pin (GPIO 46)" },
    47: { de: "Onboard WS2812B Status-LED (Lolin S3 Mini)", en: "Onboard WS2812B Status LED (Lolin S3 Mini)" },
  };

  const DEFAULT_CONFIG = {
    version: 5,
    boardType: 1,
    pinInLights: 15,
    pinInBrake: 18,
    pinInTurnL: 17,
    pinInTurnR: 16,
    pinInDdm: 21,
    pinOutLights: 5,
    pinOutBrake: 6,
    pinOutTurnL: 7,
    pinOutTurnR: 8,
    pinOutDdm: 9,
    pinLedStat: 47,
    pinExt1: 12,
    pinExt2: 13,
    bmsEnabled: false,
    bmsType: 0,
    bmsMac: "00:00:00:00:00:00",
    canEnabled: true,
    canTxPin: 37,
    canRxPin: 4,
    bmsCanId: 10,
    lightsActiveLow: false,
    brakeActiveLow: true,
    turnLActiveLow: true,
    turnRActiveLow: true,
    lightsIsPushbutton: true,
    turnLIsPushbutton: true,
    turnRIsPushbutton: true,
    displayControlsLights: true,
    displayP01: false,
    debugApp: false,
    debugBms: false,
    ddmIsPushbutton: false,
    ddmActiveLow: true,
    lightsFadeMs: 600,
    strobeOnMs: 50,
    strobeOffMs: 50,
    strobeCount: 10,
    blinkOnMs: 500,
    blinkOffMs: 400,
    brakeFadeoutMs: 400,
    mapOutExt1: 0,
    mapOutExt2: 0,
    nameOutExt1: "EXT1",
    nameOutExt2: "EXT2",
  };

  const I18N = {
    de: {
      subtitle: "Browser Web-Installer & USB-Konfigurator (auch komplett ohne WLED)",
      disconnected: "USB nicht verbunden",
      connected: "USB verbunden",
      reconnecting: "S3 startet neu…",
      unsaved: "Ungespeicherte Änderungen",
      browser_warn: "Dein Browser unterstützt keine Web Serial API. Bitte nutze <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong> oder <strong>Opera</strong> am Desktop (HTTPS oder localhost).",
      tab_install: "1. Web-Installer (Flash)",
      tab_config: "2. USB-Konfigurator",
      tab_diag: "3. Live-Diagnose & Konsole",
      tab_lisp: "4. VESC LispBM",
      flash_title: "Firmware per USB installieren",
      flash_desc: "Flasht die komplette ESP32-S3 ABE Control Firmware (Bootloader, Partitionstabelle und App) direkt aus dem Browser auf dein Board.",
      flash_btn: "ESP32-S3 jetzt flashen",
      flash_unsupported: "Web Serial wird von diesem Browser nicht unterstützt (bitte Chrome/Edge verwenden).",
      flash_not_allowed: "Web Serial erfordert HTTPS oder localhost.",
      flash_target: "Ziel-Hardware: ESP32-S3 Mini v1.0.0 (FH4R2, 4 MB Flash, USB-CDC)",
      howto_title: "Anleitung & Hinweise",
      step_1: "ESP32-S3 per USB-C-Datenkabel am PC anschließen. Falls der Tab „USB-Konfigurator“ noch verbunden ist, vorher trennen.",
      step_2: "Auf <strong>ESP32-S3 jetzt flashen</strong> klicken und den Port (z. B. <code>USB JTAG/serial debug unit</code>) auswählen.",
      step_3: "Falls ein leeres Board nicht automatisch reagiert: <code>BOOT</code> gedrückt halten, kurz <code>RST</code> drücken, <code>BOOT</code> loslassen und erneut starten.",
      step_4: "Nach dem Flash-Vorgang in den Tab <strong>2. USB-Konfigurator</strong> wechseln, auf <strong>USB verbinden</strong> klicken und Pins/Timings/CAN/BMS speichern.",
      downloads_title: "Weitere Dateien & Dokumentation",
      downloads_desc: "Für WLED-OTA-Updates (/update_s3), das VESC LispBM-Skript oder die Hardware-Verdrahtung:",
      dl_bin: "firmware.bin herunterladen (WLED OTA)",
      btn_connect: "USB verbinden",
      btn_disconnect: "Trennen",
      btn_load: "Aus S3 laden",
      btn_save: "Auf S3 speichern",
      btn_export: "JSON Export",
      btn_import: "JSON Import",
      btn_defaults: "Werkseinstellungen",
      btn_reboot: "S3 Neustart",
      io_title: "I/O Kanäle (GPIOs, Modi & Polarität)",
      io_desc: "Pin = -1 deaktiviert den Kanal. Änderungen an GPIO-Pins lösen automatisch einen S3-Neustart aus.",
      col_chan: "Kanal",
      col_mode: "Modus (Taster)",
      col_inv: "Active-Low (Inv)",
      ch_light: "Fahrlicht",
      ch_brake: "Bremslicht",
      ch_left: "Blinker Links",
      ch_right: "Blinker Rechts",
      pushbtn_lbl: "Taster",
      map_title: "Zusatz-Ausgänge & Logic-Mapping",
      map_desc: "Ordnet EXT1 (GPIO 12) / EXT2 (GPIO 13) einer beliebigen Signalquelle zu (DDM_OUT folgt fest DDM_IN).",
      map_ext1: "Quelle: EXT1",
      map_ext2: "Quelle: EXT2",
      sys_title: "System & Display-Integration",
      sys_desc: "WS2812B Status-LED, VESC-Display-Sync und Debug-Logs über USB-Serial.",
      sys_led_gpio: "Status WS2812B-LED (GPIO)",
      sys_dcl: "Display steuert Fahrlicht (Display_Light)",
      sys_p01: "Display P01 steuert AmbiLight",
      sys_dbga: "Debug App-Logs über USB (debugApp)",
      sys_dbgb: "Debug BMS/CAN-Logs über USB (debugBms)",
      tm_title: "Timings & Lichteffekte",
      tm_desc: "Alle Zeitwerte in Millisekunden (Sofort wirksam ohne Reboot).",
      tm_fade: "Fahrlicht Fade (ms)",
      tm_bfade: "Bremslicht Fade-Out (ms)",
      tm_bon: "Blinker An (ms)",
      tm_boff: "Blinker Aus (ms)",
      tm_scnt: "Strobe Anzahl Blitze",
      tm_son: "Strobe An (ms)",
      tm_soff: "Strobe Aus (ms)",
      can_title: "VESC CAN-Bus & Smart-BMS Bridge",
      can_desc: "Einstellungen für VESC TWAI CAN und BLE-BMS-Gateway.",
      btn_poll_start: "Live-Status Polling starten",
      btn_poll_stop: "Live-Status Polling stoppen",
      btn_status_once: "Status abfragen",
      btn_clear: "Log leeren",
      live_title: "Live-Telemetrie & I/O-Zustand",
      live_desc: "Zeigt aktuelle Zustände des ESP32-S3 in Echtzeit (Polling über USB Serial, ohne WLED).",
      console_title: "USB Serial Konsole",
      btn_send: "Senden",
      lisp_btn_fetch: "Von GitHub laden (h11_VsettLisp_M0D)",
      lisp_not_loaded: "Noch nicht geladen",
      lisp_btn_download: ".lisp herunterladen",
      lisp_prof_title: "Fahrprofile (Normal &amp; S-Mode)",
      lisp_prof_desc: "Skaliert Master (P12) &amp; CAN-Slave (P11) dynamisch vom Basis-Motorstrom. Benötigt VESC Firmware v7.",
      lisp_col_gear: "Gang",
      lisp_col_n_spd: "Normal km/h",
      lisp_col_n_cur: "Normal Strom (A)",
      lisp_col_s_spd: "S-Mode km/h",
      lisp_col_s_cur: "S-Mode Strom (A)",
      lisp_gear_1: "Gang 1",
      lisp_gear_2: "Gang 2",
      lisp_gear_3: "Gang 3",
      lisp_fallback_tag: "(Fallback)",
      lisp_can_title: "CAN-Slave &amp; Rad-/Motor-Parameter",
      lisp_can_desc: "Mehrere Slave-IDs per Leerzeichen trennen (z. B. <code>49 50</code>). p06/p07 dienen als Startwerte bis zum ersten Display-Paket.",
      lisp_p06: "Raddurchmesser Zoll (p06)",
      lisp_p07: "Magnetanzahl (p07)",
      lisp_smode_title: "S-Mode &amp; ADC-Erkennung",
      lisp_smode_desc: "Gang-Sequenz + Licht-Taste AN aktiviert S-Mode; Gas + Bremse halten beendet ihn.",
      lisp_gearkey: "Gang-Kombo (<code>gear-key</code>)",
      lisp_adc_thr: "ADC-Schwelle V (<code>adc-threshold</code>)",
      lisp_adc_exit: "Exit Haltezeit s (<code>adc-hold-exit-time</code>)",
      lisp_adc2_al: "Bremse ADC2 Active-Low (<code>adc2-active-low</code>)",
      lisp_temp_title: "Temperatur-Warnungen (Display)",
      lisp_temp_desc: "Schwellwerte für die Fehler-Icons <code>E09</code> (MOSFET) und <code>E07</code> (Motor) am Display.",
      lisp_fet: "FET Temp-Limit °C (E09)",
      lisp_mot: "Motor Temp-Limit °C (E07)",
      lisp_misc_title: "Sound, ABE-Telemetrie &amp; Debug",
      lisp_misc_desc: "Motor-Töne (<code>foc-beep</code>), Speedbar-Telemetrie für ABE Control und Lisp-Konsole.",
      lisp_boot_snd: "<code>boot_sound</code> (Kim Possible)",
      lisp_unl_snd: "S-Mode <code>unlock_sound</code> (Audi)",
      lisp_spd_can: "<code>send_speed_can</code> (Speedbar)",
      lisp_dbg: "Lisp-Konsole Debug (<code>debug</code>)",
      lisp_prev_title: "Vorschau: User-Settings-Block",
      lisp_prev_desc: "Es werden nur die <code>(define ...)</code>-Werte im oberen Block ersetzt; die komplette interne Logik darunter bleibt unverändert.",
    },
    en: {
      subtitle: "Browser Web Installer & USB Configurator (works standalone without WLED)",
      disconnected: "USB Disconnected",
      connected: "USB Connected",
      reconnecting: "S3 rebooting…",
      unsaved: "Unsaved changes",
      browser_warn: "Your browser does not support Web Serial API. Please use desktop <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, or <strong>Opera</strong> (HTTPS or localhost).",
      tab_install: "1. Web Installer (Flash)",
      tab_config: "2. USB Configurator",
      tab_diag: "3. Live Diagnostics & Console",
      tab_lisp: "4. VESC LispBM",
      flash_title: "Install Firmware via USB",
      flash_desc: "Flashes the full ESP32-S3 ABE Control firmware (bootloader, partition table, and app) directly from your browser.",
      flash_btn: "Flash ESP32-S3 Now",
      flash_unsupported: "Web Serial is not supported by this browser (use Chrome/Edge).",
      flash_not_allowed: "Web Serial requires HTTPS or localhost.",
      flash_target: "Target Hardware: ESP32-S3 Mini v1.0.0 (FH4R2, 4 MB Flash, USB-CDC)",
      howto_title: "Instructions & Notes",
      step_1: "Connect the ESP32-S3 via a USB-C data cable. Disconnect the USB Configurator tab first if already connected.",
      step_2: "Click <strong>Flash ESP32-S3 Now</strong> and select the serial port (e.g. <code>USB JTAG/serial debug unit</code>).",
      step_3: "If a blank board does not respond: hold <code>BOOT</code>, tap <code>RST</code>, release <code>BOOT</code>, and retry.",
      step_4: "After flashing, switch to <strong>2. USB Configurator</strong>, click <strong>Connect USB</strong>, and save pins/timings/CAN/BMS.",
      downloads_title: "Additional Files & Documentation",
      downloads_desc: "For WLED OTA updates (/update_s3), VESC LispBM script, or wiring docs:",
      dl_bin: "Download firmware.bin (WLED OTA)",
      btn_connect: "Connect USB",
      btn_disconnect: "Disconnect",
      btn_load: "Load from S3",
      btn_save: "Save to S3",
      btn_export: "Export JSON",
      btn_import: "Import JSON",
      btn_defaults: "Factory Defaults",
      btn_reboot: "Reboot S3",
      io_title: "I/O Channels (GPIOs, Modes & Polarity)",
      io_desc: "Pin = -1 disables the channel. Changing GPIO pins automatically triggers an S3 reboot.",
      col_chan: "Channel",
      col_mode: "Mode (Pushbutton)",
      col_inv: "Active-Low (Inv)",
      ch_light: "Headlight",
      ch_brake: "Brake Light",
      ch_left: "Turn Left",
      ch_right: "Turn Right",
      pushbtn_lbl: "Pushbutton",
      map_title: "Auxiliary Outputs & Logic Mapping",
      map_desc: "Routes EXT1 (GPIO 12) and EXT2 (GPIO 13) to any signal source (DDM_OUT always follows DDM_IN).",
      map_ext1: "Source: EXT1",
      map_ext2: "Source: EXT2",
      sys_title: "System & Display Integration",
      sys_desc: "WS2812B status LED, VESC display sync, and USB serial debug logs.",
      sys_led_gpio: "Status WS2812B LED (GPIO)",
      sys_dcl: "Display controls headlight (Display_Light)",
      sys_p01: "Display P01 controls AmbiLight",
      sys_dbga: "Debug App logs over USB (debugApp)",
      sys_dbgb: "Debug BMS/CAN logs over USB (debugBms)",
      tm_title: "Timings & Light Effects",
      tm_desc: "All timings in milliseconds (applied live without reboot).",
      tm_fade: "Light Fade (ms)",
      tm_bfade: "Brake Fade-Out (ms)",
      tm_bon: "Blinker On (ms)",
      tm_boff: "Blinker Off (ms)",
      tm_scnt: "Strobe Flash Count",
      tm_son: "Strobe On (ms)",
      tm_soff: "Strobe Off (ms)",
      can_title: "VESC CAN Bus & Smart-BMS Bridge",
      can_desc: "Settings for VESC TWAI CAN and BLE BMS gateway.",
      btn_poll_start: "Start Live Polling",
      btn_poll_stop: "Stop Live Polling",
      btn_status_once: "Query Status",
      btn_clear: "Clear Log",
      live_title: "Live Telemetry & I/O State",
      live_desc: "Displays real-time ESP32-S3 states via USB Serial polling (without WLED).",
      console_title: "USB Serial Console",
      btn_send: "Send",
      lisp_btn_fetch: "Load from GitHub (h11_VsettLisp_M0D)",
      lisp_not_loaded: "Not loaded yet",
      lisp_btn_download: "Download .lisp",
      lisp_prof_title: "Riding Profiles (Normal &amp; S-Mode)",
      lisp_prof_desc: "Dynamically scales Master (P12) &amp; CAN Slave (P11) from base motor current. Requires VESC Firmware v7.",
      lisp_col_gear: "Gear",
      lisp_col_n_spd: "Normal km/h",
      lisp_col_n_cur: "Normal Current (A)",
      lisp_col_s_spd: "S-Mode km/h",
      lisp_col_s_cur: "S-Mode Current (A)",
      lisp_gear_1: "Gear 1",
      lisp_gear_2: "Gear 2",
      lisp_gear_3: "Gear 3",
      lisp_fallback_tag: "(Fallback)",
      lisp_can_title: "CAN Slave &amp; Wheel / Motor Parameters",
      lisp_can_desc: "Separate multiple slave IDs with spaces (e.g. <code>49 50</code>). p06/p07 act as initial values until the first display frame.",
      lisp_p06: "Wheel Diameter in (p06)",
      lisp_p07: "Magnet Count (p07)",
      lisp_smode_title: "S-Mode &amp; ADC Detection",
      lisp_smode_desc: "Gear combo + light button ON activates S-mode; hold throttle + brake to exit.",
      lisp_gearkey: "Gear Combo (<code>gear-key</code>)",
      lisp_adc_thr: "ADC Threshold V (<code>adc-threshold</code>)",
      lisp_adc_exit: "Exit Hold Time s (<code>adc-hold-exit-time</code>)",
      lisp_adc2_al: "Brake ADC2 Active-Low (<code>adc2-active-low</code>)",
      lisp_temp_title: "Temperature Warnings (Display)",
      lisp_temp_desc: "Thresholds for display warning icons <code>E09</code> (MOSFET) and <code>E07</code> (Motor).",
      lisp_fet: "FET Temp Limit °C (E09)",
      lisp_mot: "Motor Temp Limit °C (E07)",
      lisp_misc_title: "Sound, ABE Telemetry &amp; Debug",
      lisp_misc_desc: "Motor tones (<code>foc-beep</code>), Speedbar telemetry for ABE Control, and Lisp console.",
      lisp_boot_snd: "<code>boot_sound</code> (Kim Possible)",
      lisp_unl_snd: "S-Mode <code>unlock_sound</code> (Audi)",
      lisp_spd_can: "<code>send_speed_can</code> (Speedbar)",
      lisp_dbg: "Lisp Console Debug (<code>debug</code>)",
      lisp_prev_title: "Preview: User Settings Block",
      lisp_prev_desc: "Only the <code>(define ...)</code> values in the top block are replaced; all internal logic below remains untouched.",
    },
  };

  let lang = localStorage.getItem("abe_lang") || "de";
  let port = null;
  let reader = null;
  let writer = null;
  let readLoopActive = false;
  let rxLineBuf = "";
  let loadedConfig = structuredClone(DEFAULT_CONFIG);
  let pollTimer = null;
  let pendingResolver = null;
  let expectingReboot = false;

  const LISP_RAW_URL = "https://raw.githubusercontent.com/up2smoke/h11_VsettLisp_M0D/main/Vsett_lisp_M0D.lisp";
  let lispSourceText = "";
  let lispVersionTag = "";
  let lispFetching = false;

  const $ = (id) => document.getElementById(id);
  const qsa = (sel) => Array.from(document.querySelectorAll(sel));

  function showToast(msg, kind = "ok") {
    const t = $("toast");
    t.textContent = msg;
    t.className = `toast show ${kind}`;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      t.className = "toast";
    }, 3200);
  }

  function appendLog(line) {
    const box = $("serialLog");
    const ts = new Date().toLocaleTimeString();
    box.textContent += `[${ts}] ${line}\n`;
    if (box.textContent.length > 30000) {
      box.textContent = box.textContent.slice(-20000);
    }
    box.scrollTop = box.scrollHeight;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    const dict = I18N[lang];
    qsa("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.innerHTML = dict[k];
    });
    refreshGpioValidation();
    updateUiConnectionState();
    updateLispUiState();
  }

  function populateDropdowns() {
    qsa(".map-select").forEach((sel) => {
      sel.innerHTML = "";
      MAP_SOURCES.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = String(s.val);
        opt.textContent = s.label;
        sel.appendChild(opt);
      });
    });
  }

  function setFormValues(cfg) {
    const merged = { ...DEFAULT_CONFIG, ...cfg };
    qsa("[data-cfg]").forEach((el) => {
      const key = el.getAttribute("data-cfg");
      if (!(key in merged)) return;
      if (el.type === "checkbox") {
        el.checked = Boolean(merged[key]);
      } else {
        el.value = String(merged[key]);
      }
    });
    updateDirtyState();
    refreshGpioValidation();
  }

  function readFormValues() {
    const out = {};
    qsa("[data-cfg]").forEach((el) => {
      const key = el.getAttribute("data-cfg");
      if (el.type === "checkbox") {
        out[key] = el.checked;
      } else if (el.tagName === "SELECT" || el.type === "number") {
        const raw = el.value.trim();
        const num = raw === "" ? NaN : Number(raw);
        out[key] = Number.isFinite(num) ? Math.trunc(num) : NaN;
      } else {
        out[key] = el.value.trim();
      }
    });
    return out;
  }

  function analyzeGpioConfig(cfg) {
    const errors = [];
    const warnings = [];
    const fieldState = {}; // key -> "err" | "warn"
    const byPin = new Map();

    const setField = (key, level) => {
      if (level === "err" || !fieldState[key]) fieldState[key] = level;
    };

    for (const f of GPIO_FIELDS) {
      const pin = cfg[f.key];
      const label = lang === "de" ? f.labelDe : f.labelEn;
      const isActive = f.activeWhen ? f.activeWhen(cfg) : true;

      if (!Number.isInteger(pin) || pin < -1 || pin > 48) {
        setField(f.key, "err");
        errors.push(
          lang === "de"
            ? `${label}: Ungültiger GPIO (erlaubt: -1 zum Deaktivieren oder 0–48).`
            : `${label}: Invalid GPIO (allowed: -1 to disable or 0–48).`
        );
        continue;
      }

      if (pin === -1) continue;

      if (CRITICAL_SYSTEM_PINS[pin]) {
        const reason = CRITICAL_SYSTEM_PINS[pin][lang] || CRITICAL_SYSTEM_PINS[pin].de;
        setField(f.key, "err");
        errors.push(
          lang === "de"
            ? `${label} (GPIO ${pin}): Kritischer System-Pin gesperrt (${reason}).`
            : `${label} (GPIO ${pin}): Critical system pin blocked (${reason}).`
        );
        continue;
      }

      if (isActive) {
        if (!byPin.has(pin)) byPin.set(pin, []);
        byPin.get(pin).push({ key: f.key, label });
      }

      if (WARN_PINS[pin] && !(pin === 47 && f.key === "pinLedStat") &&
          (isActive || (f.key !== "canRxPin" && f.key !== "canTxPin"))) {
        const reason = WARN_PINS[pin][lang] || WARN_PINS[pin].de;
        setField(f.key, "warn");
        warnings.push(
          lang === "de"
            ? `${label} (GPIO ${pin}): Hinweis – ${reason}.`
            : `${label} (GPIO ${pin}): Note – ${reason}.`
        );
      }
    }

    for (const [pin, entries] of byPin.entries()) {
      if (entries.length > 1) {
        entries.forEach((e) => setField(e.key, "err"));
        const names = entries.map((e) => e.label).join(" + ");
        errors.push(
          lang === "de"
            ? `GPIO ${pin} doppelt belegt: ${names}`
            : `GPIO ${pin} assigned multiple times: ${names}`
        );
      }
    }

    return { errors, warnings, fieldState };
  }

  function refreshGpioValidation(cfg = readFormValues()) {
    const { errors, warnings, fieldState } = analyzeGpioConfig(cfg);
    GPIO_FIELDS.forEach((f) => {
      const el = document.querySelector(`[data-cfg="${f.key}"]`);
      if (!el) return;
      el.classList.toggle("input-err", fieldState[f.key] === "err");
      el.classList.toggle("input-warn", fieldState[f.key] === "warn");
    });

    const banner = $("gpioBanner");
    if (!banner) return { errors, warnings };

    if (errors.length === 0 && warnings.length === 0) {
      banner.className = "gpio-banner hidden";
      banner.innerHTML = "";
      return { errors, warnings };
    }

    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const hasErr = errors.length > 0;
    banner.className = `gpio-banner ${hasErr ? "err" : "warn"}`;

    let html = "";
    if (hasErr) {
      const title = lang === "de"
        ? "GPIO-Konflikt / gesperrter Pin (Speichern blockiert):"
        : "GPIO conflict / blocked system pin (saving blocked):";
      html += `<strong>${title}</strong><ul>${errors.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`;
    }
    if (warnings.length > 0) {
      const title = lang === "de"
        ? "GPIO-Hinweise (Speichern möglich):"
        : "GPIO warnings (saving allowed):";
      html += `<div${hasErr ? ' style="margin-top:8px;"' : ""}><strong>${title}</strong><ul>${warnings.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>`;
    }
    banner.innerHTML = html;
    return { errors, warnings };
  }

  function validateConfig(cfg) {
    const macRe = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
    if (!macRe.test(cfg.bmsMac || "")) {
      return lang === "de"
        ? "Ungültige BMS MAC-Adresse (Format AA:BB:CC:DD:EE:FF)."
        : "Invalid BMS MAC address (expected AA:BB:CC:DD:EE:FF).";
    }
    const { errors } = refreshGpioValidation(cfg);
    if (errors.length > 0) {
      return errors[0];
    }
    if (!Number.isFinite(cfg.lightsFadeMs) || !Number.isFinite(cfg.brakeFadeoutMs) || !Number.isFinite(cfg.blinkOnMs) || !Number.isFinite(cfg.strobeOnMs) ||
        cfg.lightsFadeMs < 1 || cfg.brakeFadeoutMs < 1 || cfg.blinkOnMs < 1 || cfg.strobeOnMs < 1) {
      return lang === "de"
        ? "Fade-, Blink-On- und Strobe-On-Zeiten müssen mindestens 1 ms sein."
        : "Fade, blink-on, and strobe-on timings must be at least 1 ms.";
    }
    if (!Number.isFinite(cfg.bmsCanId) || cfg.bmsCanId < 0 || cfg.bmsCanId > 254) {
      return "VESC BMS CAN-ID: 0..254";
    }
    if (!Number.isFinite(cfg.strobeCount) || cfg.strobeCount < 0 || cfg.strobeCount > 255) {
      return "Strobe Count: 0..255";
    }
    return null;
  }

  function updateDirtyState() {
    if (!port) {
      $("dirtyPill").style.display = "none";
      return;
    }
    const cur = readFormValues();
    const dirty = Object.keys(cur).some((k) => cur[k] !== loadedConfig[k]);
    $("dirtyPill").style.display = dirty ? "inline-flex" : "none";
  }

  function updateUiConnectionState() {
    const connected = Boolean(port);
    $("btnConnect").disabled = connected;
    $("btnDiagConnect").disabled = connected;
    $("btnDisconnect").disabled = !connected;
    $("btnLoad").disabled = !connected;
    $("btnSave").disabled = !connected;
    $("btnDefaults").disabled = !connected;
    $("btnReboot").disabled = !connected;
    $("btnPollToggle").disabled = !connected;
    $("btnStatusOnce").disabled = !connected;
    $("cmdInput").disabled = !connected;
    $("btnSendCmd").disabled = !connected;
    qsa(".cmd-quick").forEach((b) => { b.disabled = !connected; });

    const pill = $("connPill");
    const txt = $("connText");
    const dict = I18N[lang];
    if (connected) {
      pill.className = "pill ok";
      txt.textContent = dict.connected;
    } else if (expectingReboot) {
      pill.className = "pill warn";
      txt.textContent = dict.reconnecting;
    } else {
      pill.className = "pill";
      txt.textContent = dict.disconnected;
    }

    $("btnPollToggle").textContent = pollTimer ? dict.btn_poll_stop : dict.btn_poll_start;
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
      updateUiConnectionState();
    }
  }

  async function disconnectSerial() {
    stopPolling();
    readLoopActive = false;
    if (pendingResolver) {
      pendingResolver.reject(new Error("Disconnected"));
      pendingResolver = null;
    }
    try { if (reader) await reader.cancel(); } catch (_) {}
    try { if (writer) writer.releaseLock(); } catch (_) {}
    try { if (port) await port.close(); } catch (_) {}
    reader = null;
    writer = null;
    port = null;
    updateUiConnectionState();
    updateDirtyState();
  }

  function handleIncomingLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return;

    if (trimmed.startsWith("{")) {
      try {
        const msg = JSON.parse(trimmed);
        if (msg.type === "config" && msg.data) {
          if (msg.ver) $("fwBadge").textContent = `FW ${msg.ver}`;
          loadedConfig = { ...DEFAULT_CONFIG, ...msg.data };
          setFormValues(loadedConfig);
          if (pendingResolver && pendingResolver.expect === "config") {
            const r = pendingResolver;
            pendingResolver = null;
            r.resolve(msg);
          }
          return;
        }
        if (msg.type === "ack") {
          if (pendingResolver && pendingResolver.expect === "ack") {
            const r = pendingResolver;
            pendingResolver = null;
            r.resolve(msg);
          } else {
            showToast(msg.msg || (msg.success ? "OK" : "Fehler"), msg.success ? "ok" : "err");
          }
          return;
        }
        if (msg.type === "status") {
          if (msg.ver) $("fwBadge").textContent = `FW ${msg.ver}`;
          updateLiveTiles(msg);
          return;
        }
      } catch (_) {
        // Fall through to console log if malformed JSON
      }
    }
    appendLog(trimmed);
  }

  function updateLiveTiles(s) {
    const setTile = (id, on, text) => {
      const el = $(id);
      if (!el) return;
      el.classList.toggle("on", Boolean(on));
      el.querySelector(".v").textContent = text;
    };
    setTile("st-lights", s.lights, s.lights ? "AN" : "AUS");
    setTile("st-brake", s.brake, s.brake ? "AKTIV" : "AUS");
    setTile("st-turnL", s.turnL, s.turnL ? "AN" : "AUS");
    setTile("st-turnR", s.turnR, s.turnR ? "AN" : "AUS");
    setTile("st-hazard", s.hazard, s.hazard ? "AN" : "AUS");
    setTile("st-strobe", s.strobe, s.strobe ? "AKTIV" : "AUS");
    setTile("st-ddm", s.ddm, s.ddm ? "AN" : "AUS");
    setTile("st-disp", s.dispLight || s.ambiLight, `L:${s.dispLight ? 1 : 0} A:${s.ambiLight ? 1 : 0}`);
    const spd = s.speedValid ? `${(Number(s.speedKmh10 || 0) / 10).toFixed(1)} km/h` : "—";
    setTile("st-speed", s.speedValid, spd);
    if (s.bms && s.bms.enabled) {
      const txt = s.bms.valid
        ? `${s.bms.soc}% / ${Number(s.bms.volt).toFixed(1)}V`
        : "Warte auf BLE…";
      setTile("st-bms", s.bms.valid, txt);
    } else {
      setTile("st-bms", false, "Aus");
    }
  }

  async function startReadLoop() {
    const decoder = new TextDecoder();
    readLoopActive = true;
    rxLineBuf = "";
    try {
      while (readLoopActive && port && port.readable) {
        reader = port.readable.getReader();
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              rxLineBuf += decoder.decode(value, { stream: true });
              const lines = rxLineBuf.split(/\r?\n/);
              rxLineBuf = lines.pop() ?? "";
              for (const l of lines) handleIncomingLine(l);
            }
          }
        } finally {
          reader.releaseLock();
          reader = null;
        }
      }
    } catch (err) {
      if (readLoopActive) {
        appendLog(`[USB] Verbindung getrennt: ${err.message || err}`);
      }
    } finally {
      if (readLoopActive) {
        await disconnectSerial();
      }
    }
  }

  let txQueue = Promise.resolve();

  function sendLine(text) {
    const run = async () => {
      if (!port || !port.writable) throw new Error("USB not connected");
      const encoder = new TextEncoder();
      const data = encoder.encode(text + "\n");
      const w = port.writable.getWriter();
      writer = w;
      try {
        // Small chunk pacing for ESP32-S3 USB CDC RX reliability
        const chunkSize = 64;
        for (let i = 0; i < data.length; i += chunkSize) {
          await w.write(data.slice(i, i + chunkSize));
          if (i + chunkSize < data.length) {
            await new Promise((r) => setTimeout(r, 4));
          }
        }
      } finally {
        w.releaseLock();
        writer = null;
      }
    };
    const next = txQueue.then(run, run);
    txQueue = next.catch(() => {});
    return next;
  }

  function sendAndWait(payloadObj, expect, timeoutMs = 3000) {
    return new Promise(async (resolve, reject) => {
      if (pendingResolver) {
        pendingResolver.reject(new Error("Superseded"));
        pendingResolver = null;
      }
      const timer = setTimeout(() => {
        if (pendingResolver) {
          pendingResolver = null;
          reject(new Error("Timeout waiting for ESP32-S3"));
        }
      }, timeoutMs);

      pendingResolver = {
        expect,
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); },
      };

      try {
        await sendLine(JSON.stringify(payloadObj));
      } catch (err) {
        clearTimeout(timer);
        pendingResolver = null;
        reject(err);
      }
    });
  }

  async function connectSerial() {
    if (!("serial" in navigator)) {
      showToast("Web Serial nicht unterstützt", "err");
      return;
    }
    try {
      const selected = await navigator.serial.requestPort();
      await selected.open({ baudRate: 115200 });
      try {
        await selected.setSignals({ dataTerminalReady: true, requestToSend: false });
      } catch (_) {}

      port = selected;
      expectingReboot = false;
      updateUiConnectionState();
      startReadLoop();

      // Brief settle delay after USB CDC open, then fetch active NVS config
      await new Promise((r) => setTimeout(r, 150));
      await loadFromDevice();
    } catch (err) {
      if (err && err.name !== "NotFoundError") {
        showToast(err.message || "Verbindung fehlgeschlagen", "err");
      }
      await disconnectSerial();
    }
  }

  async function loadFromDevice() {
    try {
      const res = await sendAndWait({ cmd: "getConfig" }, "config", 3000);
      showToast(lang === "de" ? "Konfiguration vom S3 geladen" : "Loaded config from S3", "ok");
      return res;
    } catch (err) {
      showToast(err.message, "err");
      return null;
    }
  }

  async function saveToDevice() {
    const cfg = readFormValues();
    const errMsg = validateConfig(cfg);
    if (errMsg) {
      const banner = $("gpioBanner");
      if (banner && !banner.classList.contains("hidden")) {
        banner.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      showToast(errMsg, "err");
      return;
    }
    try {
      const ack = await sendAndWait({ cmd: "setConfig", save: true, reboot: false, data: cfg }, "ack", 4000);
      if (ack.success) {
        loadedConfig = { ...loadedConfig, ...cfg };
        updateDirtyState();
        if (ack.reboot) {
          expectingReboot = true;
          showToast(
            lang === "de"
              ? "Gespeichert! S3 startet neu — nach ~3s neu verbinden."
              : "Saved! S3 rebooting — reconnect in ~3s.",
            "ok"
          );
          setTimeout(() => { disconnectSerial(); }, 400);
        } else {
          showToast(lang === "de" ? "Gespeichert & live übernommen!" : "Saved & applied live!", "ok");
        }
      } else {
        showToast(ack.msg || "Save failed", "err");
      }
    } catch (err) {
      showToast(err.message, "err");
    }
  }

  async function restoreDefaults() {
    const ok = confirm(
      lang === "de"
        ? "Alle Einstellungen auf Werkseinstellungen zurücksetzen und S3 neu starten?"
        : "Restore factory defaults and reboot ESP32-S3?"
    );
    if (!ok) return;
    try {
      const ack = await sendAndWait({ cmd: "resetDefaults" }, "ack", 3000);
      expectingReboot = true;
      showToast(ack.msg || "Defaults restored", "ok");
      setTimeout(() => { disconnectSerial(); }, 400);
    } catch (err) {
      showToast(err.message, "err");
    }
  }

  async function rebootDevice() {
    try {
      await sendAndWait({ cmd: "reboot" }, "ack", 2500);
      expectingReboot = true;
      showToast(lang === "de" ? "S3 startet neu…" : "Rebooting S3…", "ok");
      setTimeout(() => { disconnectSerial(); }, 400);
    } catch (err) {
      showToast(err.message, "err");
    }
  }

  function exportJson() {
    const cfg = readFormValues();
    const blob = new Blob([JSON.stringify(cfg, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "abe_control_config.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file) {
    const readerFile = new FileReader();
    readerFile.onload = () => {
      try {
        const parsed = JSON.parse(String(readerFile.result));
        const data = parsed.data ? parsed.data : parsed;
        setFormValues(data);
        showToast(
          lang === "de" ? "JSON importiert (noch auf S3 speichern!)" : "JSON imported (click Save to apply)",
          "ok"
        );
      } catch (_) {
        showToast(lang === "de" ? "Ungültige JSON-Datei" : "Invalid JSON file", "err");
      }
    };
    readerFile.readAsText(file);
  }

  // =========================================================================
  // TAB 4: VESC LISPBM CONFIGURATOR (h11_VsettLisp_M0D)
  // =========================================================================

  function findLispDefine(line) {
    const m = line.match(/^([ \t]*\(define[ \t]+)([A-Za-z0-9_-]+)([ \t]+)/);
    if (!m) return null;
    const openIdx = line.indexOf("(");
    let depth = 0;
    let closeIdx = -1;
    for (let i = openIdx; i < line.length; i++) {
      const ch = line[i];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx < 0) return null;
    const valStart = m[0].length;
    return {
      key: m[2],
      prefix: line.slice(0, valStart),
      value: line.slice(valStart, closeIdx).trim(),
      suffix: line.slice(closeIdx),
    };
  }

  function updateLispUiState() {
    const loaded = Boolean(lispSourceText);
    $("btnLispDownload").disabled = !loaded;
    qsa("#lispForm input").forEach((el) => { el.disabled = !loaded; });

    const pill = $("lispSourcePill");
    if (lispFetching) {
      pill.className = "pill warn";
      pill.textContent = lang === "de" ? "Lade aus GitHub…" : "Loading from GitHub…";
    } else if (loaded) {
      pill.className = "pill ok";
      pill.textContent = lispVersionTag ? `GitHub (${lispVersionTag})` : "GitHub";
    } else {
      pill.className = "pill";
      pill.textContent = I18N[lang].lisp_not_loaded;
    }
  }

  function parseLispToForm(text) {
    const lines = text.split(/\r?\n/);
    const defines = new Map();
    let verTag = "";
    for (let i = 0; i < Math.min(lines.length, 6); i++) {
      const vm = lines[i].match(/;;;(v[^;]+);;;/i);
      if (vm) { verTag = vm[1].trim(); break; }
    }
    for (const l of lines) {
      const d = findLispDefine(l);
      if (d && !defines.has(d.key)) defines.set(d.key, d.value);
    }

    lispVersionTag = verTag;

    qsa("[data-lisp-prof]").forEach((el) => {
      const key = el.getAttribute("data-lisp-prof");
      const idx = Number(el.getAttribute("data-lisp-idx"));
      const raw = defines.get(key) || "";
      const nums = raw.match(/-?\d+/g) || [];
      el.value = nums[idx] !== undefined ? nums[idx] : "";
    });

    qsa("[data-lisp-key]").forEach((el) => {
      const key = el.getAttribute("data-lisp-key");
      const raw = defines.get(key);
      if (raw === undefined) { el.value = ""; return; }
      if (key === "can_slave_id_list" || key === "gear-key") {
        const nums = raw.match(/-?\d+/g) || [];
        el.value = nums.join(" ");
      } else {
        el.value = raw;
      }
    });

    qsa("[data-lisp-bool]").forEach((el) => {
      const key = el.getAttribute("data-lisp-bool");
      const raw = defines.get(key);
      el.checked = raw !== undefined && Number(raw) !== 0;
    });

    updateLispUiState();
    refreshLispPreview();
  }

  function readLispFormValues() {
    const vals = {};
    const profMap = new Map();
    qsa("[data-lisp-prof]").forEach((el) => {
      const key = el.getAttribute("data-lisp-prof");
      const idx = Number(el.getAttribute("data-lisp-idx"));
      if (!profMap.has(key)) profMap.set(key, [0, 0]);
      profMap.get(key)[idx] = Number(el.value.trim());
    });
    for (const [k, pair] of profMap.entries()) {
      vals[k] = pair;
    }

    qsa("[data-lisp-key]").forEach((el) => {
      const key = el.getAttribute("data-lisp-key");
      if (key === "can_slave_id_list" || key === "gear-key") {
        vals[key] = el.value.trim();
      } else {
        const raw = el.value.trim();
        vals[key] = raw === "" ? NaN : Number(raw);
      }
    });

    qsa("[data-lisp-bool]").forEach((el) => {
      vals[el.getAttribute("data-lisp-bool")] = el.checked ? 1 : 0;
    });
    return vals;
  }

  function validateLispForm(vals) {
    const profKeys = ["profile_1", "profile_2", "profile_3", "profile_S1", "profile_S2", "profile_S3"];
    for (const k of profKeys) {
      const [spd, cur] = vals[k] || [];
      if (!Number.isFinite(spd) || spd < 1 || !Number.isFinite(cur) || cur < 1) {
        return `${k}: ${lang === "de" ? "Geschwindigkeit und Strom müssen >= 1 sein." : "Speed and current must be >= 1."}`;
      }
    }
    const ids = (vals.can_slave_id_list || "").split(/[\s,;]+/).filter(Boolean).map(Number);
    if (ids.length === 0 || ids.some((n) => !Number.isInteger(n) || n < 0 || n > 254)) {
      return lang === "de"
        ? "can_slave_id_list: Mindestens eine gültige CAN-ID (0–254) angeben."
        : "can_slave_id_list: Enter at least one valid CAN ID (0–254).";
    }
    const gears = (vals["gear-key"] || "").split(/[\s,;]+/).filter(Boolean).map(Number);
    if (gears.length === 0 || gears.some((n) => !Number.isInteger(n) || n < 1 || n > 3)) {
      return lang === "de"
        ? "gear-key: Gültige Gänge 1–3 durch Leerzeichen getrennt angeben."
        : "gear-key: Enter valid gears 1–3 separated by spaces.";
    }
    for (const k of ["p06", "p07", "adc-threshold", "adc-hold-exit-time", "fet-temp-limit", "motor-temp-limit"]) {
      if (!Number.isFinite(vals[k]) || vals[k] <= 0) {
        return `${k}: ${lang === "de" ? "Muss größer als 0 sein." : "Must be greater than 0."}`;
      }
    }
    return null;
  }

  function formatLispReplacement(key, val) {
    if (Array.isArray(val)) {
      return `(list ${Math.trunc(val[0])} ${Math.trunc(val[1])})`;
    }
    if (key === "can_slave_id_list") {
      const nums = val.split(/[\s,;]+/).filter(Boolean).map((x) => Math.trunc(Number(x)));
      return `(list ${nums.join(" ")})`;
    }
    if (key === "gear-key") {
      const nums = val.split(/[\s,;]+/).filter(Boolean).map((x) => Math.trunc(Number(x)));
      return `[${nums.join(" ")}]`;
    }
    if (key === "fet-temp-limit" || key === "motor-temp-limit") {
      return Number.isInteger(val) ? val.toFixed(1) : String(val);
    }
    if (key === "p06" || key === "p07" ||
        key === "adc2-active-low" || key === "boot_sound" || key === "unlock_sound" ||
        key === "send_speed_can" || key === "debug") {
      return String(Math.trunc(val));
    }
    return String(val);
  }

  function buildLispScript(vals = readLispFormValues()) {
    if (!lispSourceText) return "";
    const eol = lispSourceText.includes("\r\n") ? "\r\n" : "\n";
    const lines = lispSourceText.split(/\r?\n/);
    const err = validateLispForm(vals);
    if (err) return { error: err, text: "" };

    const outLines = lines.map((line) => {
      const d = findLispDefine(line);
      if (!d || !(d.key in vals)) return line;
      return d.prefix + formatLispReplacement(d.key, vals[d.key]) + d.suffix;
    });
    return { error: null, text: outLines.join(eol) };
  }

  function refreshLispPreview() {
    const pre = $("lispPreview");
    if (!pre) return;
    if (!lispSourceText) {
      pre.textContent = lang === "de" ? "Noch kein Lisp-Skript geladen…" : "No Lisp script loaded yet…";
      return;
    }
    const res = buildLispScript();
    if (res.error) {
      pre.textContent = `[!] ${res.error}`;
      return;
    }
    const lines = res.text.split(/\r?\n/);
    const cutIdx = lines.findIndex((l) => /Stuff below this line/i.test(l));
    const head = lines.slice(0, cutIdx > 0 ? cutIdx + 1 : 80);
    const dbgLine = lines.find((l) => /^\s*\(define\s+debug\s+/.test(l));
    if (dbgLine && !head.includes(dbgLine)) {
      head.push("", "; ...", dbgLine);
    }
    pre.textContent = head.join("\n");
  }

  async function fetchLispFromGithub(silent = false) {
    lispFetching = true;
    updateLispUiState();
    try {
      const resp = await fetch(`${LISP_RAW_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      lispSourceText = text;
      lispFetching = false;
      parseLispToForm(text);
      if (!silent) {
        showToast(lang === "de" ? "Vsett_lisp_M0D.lisp von GitHub geladen" : "Loaded Vsett_lisp_M0D.lisp from GitHub", "ok");
      }
    } catch (err) {
      lispFetching = false;
      updateLispUiState();
      if (!silent) {
        showToast(
          (lang === "de" ? "GitHub-Abruf fehlgeschlagen: " : "GitHub fetch failed: ") + (err.message || err),
          "err"
        );
      }
    }
  }

  function downloadLispScript() {
    const res = buildLispScript();
    if (res.error) {
      showToast(res.error, "err");
      return;
    }
    const blob = new Blob([res.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Vsett_lisp_M0D.lisp";
    a.click();
    URL.revokeObjectURL(url);
  }

  function init() {
    populateDropdowns();
    setFormValues(DEFAULT_CONFIG);

    if (!("serial" in navigator)) {
      $("browserWarn").classList.remove("hidden");
    }

    // Load manifest version badge even before USB connect
    fetch("./manifest.json")
      .then((r) => r.ok ? r.json() : null)
      .then((m) => {
        if (m && m.version) $("fwBadge").textContent = `Installer v${m.version}`;
      })
      .catch(() => {});

    // Tabs
    qsa(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        qsa(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
        qsa(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
        if (target === "lisp" && !lispSourceText && !lispFetching) {
          fetchLispFromGithub(false);
        }
      });
    });

    // Disconnect USB config session automatically when user starts ESP Web Tools flash
    const installer = $("espInstaller");
    if (installer) {
      installer.addEventListener("click", () => {
        if (port) disconnectSerial();
      });
    }

    $("langBtn").addEventListener("click", () => {
      lang = lang === "de" ? "en" : "de";
      localStorage.setItem("abe_lang", lang);
      applyLang();
    });

    $("btnConnect").addEventListener("click", connectSerial);
    $("btnDiagConnect").addEventListener("click", connectSerial);
    $("btnDisconnect").addEventListener("click", disconnectSerial);
    $("btnLoad").addEventListener("click", loadFromDevice);
    $("btnSave").addEventListener("click", saveToDevice);
    $("btnDefaults").addEventListener("click", restoreDefaults);
    $("btnReboot").addEventListener("click", rebootDevice);
    $("btnExport").addEventListener("click", exportJson);
    $("btnImport").addEventListener("click", () => $("importFile").click());
    $("importFile").addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (f) importJson(f);
      ev.target.value = "";
    });

    $("btnStatusOnce").addEventListener("click", () => sendLine(JSON.stringify({ cmd: "getStatus" })).catch(() => {}));
    $("btnPollToggle").addEventListener("click", () => {
      if (pollTimer) {
        stopPolling();
      } else {
        sendLine(JSON.stringify({ cmd: "getStatus" })).catch(() => {});
        pollTimer = setInterval(() => {
          sendLine(JSON.stringify({ cmd: "getStatus" })).catch(() => stopPolling());
        }, 600);
        updateUiConnectionState();
      }
    });

    $("btnClearLog").addEventListener("click", () => { $("serialLog").textContent = ""; });
    $("btnSendCmd").addEventListener("click", () => {
      const val = $("cmdInput").value.trim();
      if (!val) return;
      sendLine(val).catch((e) => showToast(e.message, "err"));
      $("cmdInput").value = "";
    });
    $("cmdInput").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") $("btnSendCmd").click();
    });
    qsa(".cmd-quick").forEach((b) => {
      b.addEventListener("click", () => {
        const c = b.getAttribute("data-cmd");
        sendLine(c).catch((e) => showToast(e.message, "err"));
      });
    });

    qsa("[data-cfg]").forEach((el) => {
      const onCfgChange = () => {
        updateDirtyState();
        refreshGpioValidation();
      };
      el.addEventListener("input", onCfgChange);
      el.addEventListener("change", onCfgChange);
    });

    $("btnLispFetch").addEventListener("click", () => fetchLispFromGithub(false));
    $("btnLispDownload").addEventListener("click", downloadLispScript);
    qsa("[data-lisp-prof], [data-lisp-key], [data-lisp-bool]").forEach((el) => {
      el.addEventListener("input", refreshLispPreview);
      el.addEventListener("change", refreshLispPreview);
    });
    updateLispUiState();

    if ("serial" in navigator) {
      navigator.serial.addEventListener("disconnect", (ev) => {
        if (port && ev.target === port) {
          disconnectSerial();
        }
      });
    }

    applyLang();
    fetchLispFromGithub(true);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
