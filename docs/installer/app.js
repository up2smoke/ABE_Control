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
    0: { de: "Strapping-/Boot-Pin (GPIO 0)", en: "Strapping/Boot pin (GPIO 0)" },
    1: { de: "WLED_RX (UART1 Standard-Pin)", en: "WLED_RX (UART1 default pin)" },
    2: { de: "WLED_TX (UART1 Standard-Pin)", en: "WLED_TX (UART1 default pin)" },
    3: { de: "Strapping-/JTAG-Pin (GPIO 3)", en: "Strapping/JTAG pin (GPIO 3)" },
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
      sys_led_gpio: "Status WS2812B-LED",
      sys_dcl: "Display steuert Fahrlicht (Display_Light)",
      sys_p01: "Display P01 steuert AmbiLight",
      sys_dbga: "Debug App-Logs über USB (debugApp)",
      sys_dbgb: "Debug BMS/CAN-Logs über USB (debugBms)",
      tm_title: "Timings & Lichteffekte",
      tm_desc: "Alle Zeitwerte in Millisekunden (Sofort wirksam ohne Reboot).",
      tm_fade: "Fahrlicht Fade",
      tm_bfade: "Bremslicht Fade-Out",
      tm_bon: "Blinker An",
      tm_boff: "Blinker Aus",
      tm_scnt: "Strobe Anzahl Blitze",
      tm_son: "Strobe An",
      tm_soff: "Strobe Aus",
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
      lisp_btn_fetch: "Von GitHub neu laden",
      lisp_btn_local: "Lokale .lisp öffnen",
      lisp_not_loaded: "Noch nicht geladen",
      lisp_fw_req: "Benötigt VESC Firmware v7",
      lisp_btn_download: ".lisp herunterladen",
      lisp_btn_copy: "Block kopieren",
      lisp_prof_title: "Fahrprofile (Normal &amp; S-Mode)",
      lisp_prof_desc: '<span class="smode-hint hint-pset">P-Setting <code>P12</code>: Getrennter Motorstrom für Heck/Master &amp; Front/Slave, live umschaltbar</span>',
      lisp_col_gear: "Gang",
      lisp_col_kmh: "Max. Geschw.",
      lisp_col_rear: "Rear / Master",
      lisp_col_front: "Front / Slave",
      lisp_col_split: "Verhältnis (R / F)",
      lisp_normal_sub: "Standard / Straßenbetrieb",
      lisp_smode_sub: "Offener Modus (Police Mode geschützt)",
      lisp_gear_1: "Gang 1",
      lisp_gear_2: "Gang 2",
      lisp_gear_3: "Gang 3",
      lisp_gear_s1: "S-Gang 1",
      lisp_gear_s2: "S-Gang 2",
      lisp_gear_s3: "S-Gang 3",
      lisp_fallback_tag: "(Fallback)",
      lisp_brake_title: "Progressive Reed-E-Bremse (<code>P11</code>)",
      lisp_brake_desc: '<span class="smode-hint hint-pset">P-Setting <code>P11</code>: Sanft ansteigende E-Bremse, im Display (Stufe 1–5, 0 = Aus) wählbar</span>',
      lisp_prog_brake: "Progressive E-Bremse (<code>P11</code>)",
      lisp_brake_min: "Start-Bremskraft beim Antippen",
      lisp_col_p11: "Display P11",
      lisp_col_bmax: "Max. Bremskraft",
      lisp_col_bramp: "Anstiegszeit",
      lisp_col_bexp: "Kurve (Exponent)",
      lisp_p11_0: "P11 = 0 (Aus)",
      lisp_p11_1: "P11 = 1 (Very Soft)",
      lisp_p11_2: "P11 = 2 (Soft)",
      lisp_p11_3: "P11 = 3 (Medium)",
      lisp_p11_4: "P11 = 4 (Strong)",
      lisp_p11_5: "P11 = 5 (Sport / Max)",
      lisp_can_title: "CAN-Slave &amp; Rad-/Motor-Parameter",
      lisp_dual_mode: "Dual-Motor (2× VESC über CAN)",
      lisp_can_desc: '<span class="smode-hint hint-err">CAN-ID des Front-VESC (auch für Slave-Temp <code class="code-err">E07</code>/<code class="code-err">E09</code>)</span><span class="smode-hint hint-pset">P-Settings <code>P06</code>/<code>P07</code>: Startwerte bis zum ersten Display-Paket</span>',
      lisp_p06: 'Raddurchmesser Zoll (<code>P06</code>)',
      lisp_p07: 'Magnetanzahl (<code>P07</code>)',
      lisp_e06_lo: '<code class="code-err">E06</code> Cutoff-Puffer',
      lisp_e06_hi: '<code class="code-err">E06</code> Regen-Puffer',
      lisp_fet_lim: '<code class="code-err">E09</code> FET-Temp-Limit',
      lisp_smode_title: "Police Mode, S-Mode &amp; ADC",
      lisp_smode_desc: '<span class="smode-hint smode-hint-on">Gang-Sequenz + Licht-Taste AN aktiviert S-Mode</span><span class="smode-hint smode-hint-off">Gas + Bremse halten beendet ihn</span>',
      lisp_gearkey: "Gang-Kombo",
      lisp_adc_thr: "ADC-Schwelle",
      lisp_adc_exit: "Exit Haltezeit",
      lisp_adc2_al: "Bremse ADC2 Active-Low",
      lisp_misc_title: "Optionen, Sound &amp; Telemetrie",
      lisp_misc_desc: '<span class="smode-hint hint-pset">P-Setting <code>P11</code>: Progressive E-Bremse (Stufe 1–5)</span><span class="smode-hint hint-opt">Motor-Töne &amp; Speedbar-Telemetrie für ABE Control</span>',
      lisp_boot_snd: "Boot-Sound (Kim Possible)",
      lisp_unl_snd: "S-Mode Unlock-Sound",
      lisp_spd_can: "ABE Speedbar-Telemetrie",
      lisp_blink_en: "Display Blinker-Icons (CAN)",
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
      sys_led_gpio: "Status WS2812B LED",
      sys_dcl: "Display controls headlight (Display_Light)",
      sys_p01: "Display P01 controls AmbiLight",
      sys_dbga: "Debug App logs over USB (debugApp)",
      sys_dbgb: "Debug BMS/CAN logs over USB (debugBms)",
      tm_title: "Timings & Light Effects",
      tm_desc: "All timings in milliseconds (applied live without reboot).",
      tm_fade: "Light Fade",
      tm_bfade: "Brake Fade-Out",
      tm_bon: "Blinker On",
      tm_boff: "Blinker Off",
      tm_scnt: "Strobe Flash Count",
      tm_son: "Strobe On",
      tm_soff: "Strobe Off",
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
      lisp_btn_fetch: "Reload from GitHub",
      lisp_btn_local: "Open local .lisp",
      lisp_not_loaded: "Not loaded yet",
      lisp_fw_req: "Requires VESC Firmware v7",
      lisp_btn_download: "Download .lisp",
      lisp_btn_copy: "Copy block",
      lisp_prof_title: "Riding Profiles (Normal &amp; S-Mode)",
      lisp_prof_desc: '<span class="smode-hint hint-pset">P-Setting <code>P12</code>: Independent Rear/Master &amp; Front/Slave motor currents, live-switchable</span>',
      lisp_col_gear: "Gear",
      lisp_col_kmh: "Max Speed",
      lisp_col_rear: "Rear / Master",
      lisp_col_front: "Front / Slave",
      lisp_col_split: "Split (R / F)",
      lisp_normal_sub: "Standard / Street mode",
      lisp_smode_sub: "Unlocked mode (Police Mode protected)",
      lisp_gear_1: "Gear 1",
      lisp_gear_2: "Gear 2",
      lisp_gear_3: "Gear 3",
      lisp_gear_s1: "S-Gear 1",
      lisp_gear_s2: "S-Gear 2",
      lisp_gear_s3: "S-Gear 3",
      lisp_fallback_tag: "(Fallback)",
      lisp_brake_title: "Progressive Reed E-Brake (<code>P11</code>)",
      lisp_brake_desc: '<span class="smode-hint hint-pset">P-Setting <code>P11</code>: Smooth progressive E-brake, selectable on display (levels 1–5, 0 = Off)</span>',
      lisp_prog_brake: "Progressive E-Brake (<code>P11</code>)",
      lisp_brake_min: "Initial Brake Force on Tap",
      lisp_col_p11: "Display P11",
      lisp_col_bmax: "Max Brake Force",
      lisp_col_bramp: "Ramp Time",
      lisp_col_bexp: "Curve (Exponent)",
      lisp_p11_0: "P11 = 0 (Off)",
      lisp_p11_1: "P11 = 1 (Very Soft)",
      lisp_p11_2: "P11 = 2 (Soft)",
      lisp_p11_3: "P11 = 3 (Medium)",
      lisp_p11_4: "P11 = 4 (Strong)",
      lisp_p11_5: "P11 = 5 (Sport / Max)",
      lisp_can_title: "CAN Slave &amp; Wheel / Motor Parameters",
      lisp_dual_mode: "Dual Motor (2× VESC via CAN)",
      lisp_can_desc: '<span class="smode-hint hint-err">CAN ID of the front VESC (also used for slave temps <code class="code-err">E07</code>/<code class="code-err">E09</code>)</span><span class="smode-hint hint-pset">P-Settings <code>P06</code>/<code>P07</code>: initial values until the first display frame</span>',
      lisp_p06: 'Wheel Diameter in (<code>P06</code>)',
      lisp_p07: 'Magnet Count (<code>P07</code>)',
      lisp_e06_lo: '<code class="code-err">E06</code> Cutoff Buffer',
      lisp_e06_hi: '<code class="code-err">E06</code> Regen Buffer',
      lisp_fet_lim: '<code class="code-err">E09</code> FET Temp Limit',
      lisp_smode_title: "Police Mode, S-Mode &amp; ADC",
      lisp_smode_desc: '<span class="smode-hint smode-hint-on">Gear combo + light button ON activates S-mode</span><span class="smode-hint smode-hint-off">Hold throttle + brake to exit</span>',
      lisp_gearkey: "Gear Combo",
      lisp_adc_thr: "ADC Threshold",
      lisp_adc_exit: "Exit Hold Time",
      lisp_adc2_al: "Brake ADC2 Active-Low",
      lisp_misc_title: "Options, Sound &amp; Telemetry",
      lisp_misc_desc: '<span class="smode-hint hint-pset">P-Setting <code>P11</code>: Progressive E-brake (levels 1–5)</span><span class="smode-hint hint-opt">Motor tones &amp; Speedbar telemetry for ABE Control</span>',
      lisp_boot_snd: "Boot Sound (Kim Possible)",
      lisp_unl_snd: "S-Mode Unlock Sound",
      lisp_spd_can: "ABE Speedbar Telemetry",
      lisp_blink_en: "Display Blinker Icons (CAN)",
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
  let lispSourceLabel = "GitHub";
  let lispVersionTag = "";
  let lispFetching = false;
  let activeBrakeP11 = null;
  let isSingleMotor = false;
  let savedFrontValues = null;
  let savedSlaveId = "61";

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
    refreshLispPreview();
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
    try { if (reader) await reader.cancel(); } catch (_) { }
    try { if (writer) writer.releaseLock(); } catch (_) { }
    try { if (port) await port.close(); } catch (_) { }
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
    txQueue = next.catch(() => { });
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
      } catch (_) { }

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
    const dlBottom = $("btnLispDownloadBottom");
    if (dlBottom) dlBottom.disabled = !loaded;
    const copyBtn = $("btnLispCopy");
    if (copyBtn) copyBtn.disabled = !loaded;
    qsa("#lispForm input").forEach((el) => { el.disabled = !loaded; });

    const pill = $("lispSourcePill");
    if (lispFetching) {
      pill.className = "pill pill-link warn";
      pill.textContent = lang === "de" ? "Lade aus GitHub…" : "Loading from GitHub…";
    } else if (loaded) {
      pill.className = "pill pill-link ok";
      pill.textContent = lispVersionTag ? `${lispSourceLabel} (${lispVersionTag})` : lispSourceLabel;
    } else {
      pill.className = "pill pill-link";
      pill.textContent = I18N[lang].lisp_not_loaded;
    }
  }

  let lispDefinesKeys = new Set();

  function parseLispToForm(text) {
    const lines = text.split(/\r?\n/);
    const defines = new Map();
    let verTag = "";
    for (let i = 0; i < Math.min(lines.length, 6); i++) {
      const vm = lines[i].match(/^;;;\s*(v[^\r\n;]+)/i);
      if (vm) { verTag = vm[1].trim(); break; }
    }
    for (const l of lines) {
      const d = findLispDefine(l);
      if (d && !defines.has(d.key)) defines.set(d.key, d.value);
    }
    lispDefinesKeys = new Set(defines.keys());

    lispVersionTag = verTag;

    qsa("[data-lisp-arr]").forEach((el) => {
      const key = el.getAttribute("data-lisp-arr");
      const idx = Number(el.getAttribute("data-lisp-idx"));
      const raw = defines.get(key) || "";
      const nums = raw.match(/-?\d+/g) || [];
      el.value = nums[idx] !== undefined ? nums[idx] : "";
    });

    qsa("[data-lisp-key]").forEach((el) => {
      const key = el.getAttribute("data-lisp-key");
      const raw = defines.get(key);
      if (raw === undefined) { el.value = ""; return; }
      if (key === "gear-key") {
        const nums = raw.match(/-?\d+/g) || [];
        el.value = nums.join(" ");
      } else if (key === "slave-id") {
        const n = Number(raw);
        if (n > 0) savedSlaveId = String(n);
        el.value = String(n);
        const dualEl = $("lispDualToggle");
        if (dualEl) dualEl.checked = n > 0;
        isSingleMotor = !(n > 0);
      } else {
        el.value = raw;
      }
    });

    qsa("[data-lisp-bool]").forEach((el) => {
      const key = el.getAttribute("data-lisp-bool");
      const raw = defines.get(key);
      if (raw === undefined && key === "dual_enable") {
        const sid = Number(defines.get("slave-id"));
        el.checked = Number.isFinite(sid) ? sid > 0 : true;
        isSingleMotor = !el.checked;
      } else {
        el.checked = raw !== undefined && Number(raw) !== 0;
        if (key === "dual_enable") isSingleMotor = !el.checked;
      }
    });

    parseDevProtoToForm(text);
    updateLispUiState();
    refreshLispPreview();
  }

  let devInitialSnap = null;

  function maskToBit(m) {
    const n = Number(m);
    if (!Number.isInteger(n) || n <= 0) return "";
    return Math.round(Math.log2(n));
  }

  function readDevSnap() {
    const snap = {};
    qsa("[data-dev-key], [data-dev-bit]").forEach((el) => {
      const k = el.getAttribute("data-dev-key") || el.getAttribute("data-dev-bit");
      snap[k] = el.value.trim();
    });
    return snap;
  }

  function parseDevProtoToForm(text) {
    const setDev = (k, v) => {
      const el = document.querySelector(`[data-dev-key="${k}"]`);
      if (el && v !== undefined && v !== null) el.value = String(v);
    };
    const setBit = (k, mask) => {
      const el = document.querySelector(`[data-dev-bit="${k}"]`);
      if (el && mask !== undefined && mask !== null) el.value = String(maskToBit(mask));
    };
    const mB3 = text.match(/\(bufset-u8\s+esc-pkt\s+(\d+)\s+b3\)/);
    const b3Def = mB3 ? mB3[1] : "3";
    setDev("light-byte", b3Def);
    setDev("smode-byte", b3Def);
    setDev("e06-byte", b3Def);
    setDev("e07-byte", b3Def);
    setDev("e08-byte", b3Def);
    setDev("e09-byte", b3Def);

    const mLight = text.match(/\(if\s+\(=\s+last-light\s+1\)\s+\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)\)/);
    if (mLight) setBit("light-bit", mLight[1]);
    const mSmode = text.match(/\(if\s+\(=\s+s-mode\s+1\)\s+\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)\)/);
    if (mSmode) setBit("smode-bit", mSmode[1]);
    const mBrake = text.match(/\(bufset-u8\s+esc-pkt\s+(\d+)\s+\(if\s+\(=\s+a2\s+1\)\s+(\d+)\s+0\)\)/);
    if (mBrake) { setDev("brake-byte", mBrake[1]); setBit("brake-bit", mBrake[2]); }
    const mDual = text.match(/\(bufset-u8\s+esc-pkt\s+(\d+)\s+\(if\s+[^\r\n]*p12-raw\s+3\)+\s+(\d+)\s+0\)\)/);
    if (mDual) { setDev("dual-byte", mDual[1]); setBit("dual-bit", mDual[2]); }
    const mLbtn = text.match(/\(var\s+lb\s+\(if\s+\(=\s+(\d+)\s+\(bitwise-and\s+\d+\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)\)\s+1\s+0\)\)/);
    if (mLbtn) { setBit("lbtn-bit", mLbtn[1]); setDev("lbtn-byte", mLbtn[2]); }
    const mE06 = text.match(/^[ \t]+;;\s*E06[^\r\n]*\r?\n(?:[^\r\n]*\r?\n){0,2}[^\r\n]*\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)/m);
    if (mE06) setBit("e06-bit", mE06[1]);
    const mE06Hi = text.match(/\(var\s+vmax\s+\(-\s+\(\*\s+\(conf-get\s+'si-battery-cells\)\s+\(conf-get\s+'bms-vmax-limit-end\)\)\s+([0-9.]+)\)\)/);
    if (mE06Hi) setDev("e06-high-buf", mE06Hi[1]);
    const mE06Lo = text.match(/\(\<\s+vin\s+\(\+\s+\(conf-get\s+'l-battery-cut-end\)\s+([0-9.]+)\)\)/);
    if (mE06Lo) setDev("e06-low-buf", mE06Lo[1]);
    const mE07 = text.match(/^[ \t]+;;\s*E07[^\r\n]*\r?\n(?:[^\r\n]*\r?\n){0,2}[^\r\n]*\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)/m);
    if (mE07) setBit("e07-bit", mE07[1]);
    const mE08 = text.match(/^[ \t]+;;\s*E08[^\r\n]*\r?\n(?:[^\r\n]*\r?\n){0,2}[^\r\n]*\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)/m);
    if (mE08) setBit("e08-bit", mE08[1]);
    const mE09 = text.match(/^[ \t]+;;\s*E09[^\r\n]*\r?\n(?:[^\r\n]*\r?\n){0,2}[^\r\n]*\(setq\s+b3\s+\(bitwise-or\s+b3\s+(\d+)\)\)/m);
    if (mE09) setBit("e09-bit", mE09[1]);

    const mBlinkB = text.match(/\(bufset-u8\s+esc-pkt\s+(\d+)\s+b13\)/);
    const b13Def = mBlinkB ? mBlinkB[1] : "13";
    setDev("blink-l-byte", b13Def);
    setDev("blink-r-byte", b13Def);
    const mBlinkL = text.match(/\(if\s+\(or\s+\(=\s+blinker\s+1\)\s+\(=\s+blinker\s+3\)\)\s+\(setq\s+b13\s+\(bitwise-or\s+b13\s+(\d+)\)\)\)/);
    if (mBlinkL) setBit("blink-l-bit", mBlinkL[1]);
    const mBlinkR = text.match(/\(if\s+\(or\s+\(=\s+blinker\s+2\)\s+\(=\s+blinker\s+3\)\)\s+\(setq\s+b13\s+\(bitwise-or\s+b13\s+(\d+)\)\)\)/);
    if (mBlinkR) setBit("blink-r-bit", mBlinkR[1]);

    // Display -> ESC P-Settings & inputs
    const mP01 = text.match(/\(var\s+amb\s+\(if\s+\(=\s+(\d+)\s+\(bitwise-and\s+\d+\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)\)\s+1\s+0\)\)/);
    if (mP01) { setBit("p01-bit", mP01[1]); setDev("p01-byte", mP01[2]); }
    const mP06 = text.match(/\(var\s+np6\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)/);
    if (mP06) setDev("p06-byte", mP06[1]);
    const mP07 = text.match(/\(var\s+np7\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)/);
    if (mP07) setDev("p07-byte", mP07[1]);
    const mB11 = text.match(/\(var\s+b11\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)/);
    const b11Def = mB11 ? mB11[1] : "11";
    setDev("p11-byte", b11Def);
    setDev("p12-byte", b11Def);
    const mP12 = text.match(/\(setq\s+p12-raw\s+(?:\(\/\s+)?\(bitwise-and\s+b11\s+(\d+)\)(?:\s+(\d+)\))?\)/);
    if (mP12) setDev("p12-bit", mP12[2] ? maskToBit(mP12[2]) : 0);
    const mP11 = text.match(/\(setq\s+p11-raw\s+(?:\(\/\s+)?\(bitwise-and\s+b11\s+(\d+)\)(?:\s+(\d+)\))?\)/);
    if (mP11) setDev("p11-bit", mP11[2] ? maskToBit(mP11[2]) : 0);
    const mTc = text.match(/\(var\s+tc\s+\(if\s+\(=\s+(\d+)\s+\(bitwise-and\s+\d+\s+\(bufget-u8\s+disp-pkt\s+(\d+)\)\)\)\s+1\s+0\)\)/);
    if (mTc) { setBit("tc-bit", mTc[1]); setDev("tc-byte", mTc[2]); }

    devInitialSnap = readDevSnap();
  }

  function applyDevProtoPatches(text) {
    if (!devInitialSnap) return text;
    const cur = readDevSnap();
    const changedKeys = Object.keys(cur).filter((k) => cur[k] !== devInitialSnap[k]);
    if (changedKeys.length === 0) return text;

    const getByte = (k, fb) => {
      const n = Math.trunc(Number(cur[k]));
      return Number.isFinite(n) && n >= 0 && n <= 14 ? n : fb;
    };
    const getMask = (k, fb) => {
      const b = Math.trunc(Number(cur[k]));
      return Number.isFinite(b) && b >= 0 && b <= 7 ? (1 << b) : fb;
    };
    const getFloat = (k, fb) => {
      const n = Number(cur[k]);
      if (!Number.isFinite(n)) return fb;
      return Number.isInteger(n) ? n.toFixed(1) : String(n);
    };

    let out = text;
    const e06Lo = getFloat("e06-low-buf", "1.0"), e06Hi = getFloat("e06-high-buf", "0.2");
    if (changedKeys.every((k) => k === "e06-low-buf" || k === "e06-high-buf")) {
      out = out.replace(/(\(var\s+vmax\s+\(-\s+\(\*\s+\(conf-get\s+'si-battery-cells\)\s+\(conf-get\s+'bms-vmax-limit-end\)\)\s+)[0-9.]+(\)\))/, `$1${e06Hi}$2`);
      out = out.replace(/(\(\<\s+vin\s+\(\+\s+\(conf-get\s+'l-battery-cut-end\)\s+)[0-9.]+(\)\))/, `$1${e06Lo}$2`);
      return out;
    }
    const lbtnB = getByte("lbtn-byte", 9), lbtnM = getMask("lbtn-bit", 8);
    out = out.replace(
      /(\(var\s+lb\s+\(if\s+\(=\s+)\d+(\s+\(bitwise-and\s+)\d+(\s+\(bufget-u8\s+disp-pkt\s+)\d+(\)\)\)\s+1\s+0\)\))/,
      `$1${lbtnM}$2${lbtnM}$3${lbtnB}$4`
    );
    const p01B = getByte("p01-byte", 9), p01M = getMask("p01-bit", 32);
    out = out.replace(
      /(\(var\s+amb\s+\(if\s+\(=\s+)\d+(\s+\(bitwise-and\s+)\d+(\s+\(bufget-u8\s+disp-pkt\s+)\d+(\)\)\)\s+1\s+0\)\))/,
      `$1${p01M}$2${p01M}$3${p01B}$4`
    );
    const p06B = getByte("p06-byte", 13);
    out = out.replace(/(\(var\s+np6\s+\(bufget-u8\s+disp-pkt\s+)\d+(\)\))/, `$1${p06B}$2`);
    const p07B = getByte("p07-byte", 12);
    out = out.replace(/(\(var\s+np7\s+\(bufget-u8\s+disp-pkt\s+)\d+(\)\))/, `$1${p07B}$2`);
    const p11B = getByte("p11-byte", 11);
    const p11Start = Math.max(0, Math.min(5, Math.trunc(Number(cur["p11-bit"])) || 0));
    const p11Mask = 7 << p11Start, p11Div = 1 << p11Start;
    const p12B = getByte("p12-byte", 11);
    const p12Start = Math.max(0, Math.min(5, Math.trunc(Number(cur["p12-bit"])) || 0));
    const p12Mask = 7 << p12Start, p12Div = 1 << p12Start;
    const p12Expr = p12Div > 1
      ? `(setq p12-raw (/ (bitwise-and (bufget-u8 disp-pkt ${p12B}) ${p12Mask}) ${p12Div}))`
      : `(setq p12-raw (bitwise-and (bufget-u8 disp-pkt ${p12B}) ${p12Mask}))`;
    const p11Expr = p11Div > 1
      ? `(setq p11-raw (/ (bitwise-and (bufget-u8 disp-pkt ${p11B}) ${p11Mask}) ${p11Div}))`
      : `(setq p11-raw (bitwise-and (bufget-u8 disp-pkt ${p11B}) ${p11Mask}))`;
    const eolDisp = out.includes("\r\n") ? "\r\n" : "\n";
    out = out.replace(
      /[ \t]*\(var\s+b11\s+\(bufget-u8\s+disp-pkt\s+\d+\)\)[\r\n]+[ \t]*\(setq\s+p12-raw[^\r\n]*\)[\r\n]+[ \t]*\(setq\s+p11-raw[^\r\n]*\)/,
      `                ${p12Expr}${eolDisp}                ${p11Expr}`
    );
    const tcB = getByte("tc-byte", 6), tcM = getMask("tc-bit", 4);
    out = out.replace(
      /(\(var\s+tc\s+\(if\s+\(=\s+)\d+(\s+\(bitwise-and\s+)\d+(\s+\(bufget-u8\s+disp-pkt\s+)\d+(\)\)\)\s+1\s+0\)\))/,
      `$1${tcM}$2${tcM}$3${tcB}$4`
    );

    const lightB = getByte("light-byte", 3), lightM = getMask("light-bit", 2);
    const smodeB = getByte("smode-byte", 3), smodeM = getMask("smode-bit", 4);
    const e06B = getByte("e06-byte", 3), e06M = getMask("e06-bit", 8);
    const e07B = getByte("e07-byte", 3), e07M = getMask("e07-bit", 1);
    const e08B = getByte("e08-byte", 3), e08M = getMask("e08-bit", 32);
    const e09B = getByte("e09-byte", 3), e09M = getMask("e09-bit", 16);
    const brakeB = getByte("brake-byte", 4), brakeM = getMask("brake-bit", 32);
    const dualB = getByte("dual-byte", 5), dualM = getMask("dual-bit", 32);
    const blinkLB = getByte("blink-l-byte", 13), blinkLM = getMask("blink-l-bit", 64);
    const blinkRB = getByte("blink-r-byte", 13), blinkRM = getMask("blink-r-bit", 128);

    const eol = out.includes("\r\n") ? "\r\n" : "\n";
    const usedBytes = [...new Set([lightB, smodeB, e06B, e07B, e08B, e09B, brakeB, dualB, blinkLB, blinkRB])].sort((a, b) => a - b);
    const orExpr = (b, m) => `(bufset-u8 esc-pkt ${b} (bitwise-or (bufget-u8 esc-pkt ${b}) ${m}))`;

    const block = [
      "        ;;; Display Indicators",
      ...usedBytes.map((b) => `        (bufset-u8 esc-pkt ${b} 0)`),
      `        (if (= a2 1) ${orExpr(brakeB, brakeM)})`,
      `        (if (= s-mode 1) ${orExpr(smodeB, smodeM)})`,
      `        (if (= last-light 1) ${orExpr(lightB, lightM)})`,
      "        (var vin (get-vin))",
      "        (var flt (get-fault))",
      `        (var vmax (- (* (conf-get 'si-battery-cells) (conf-get 'bms-vmax-limit-end)) ${e06Hi}))`,
      `        (if (or (< vin (+ (conf-get 'l-battery-cut-end) ${e06Lo})) (and (> vmax 0) (> vin vmax)) (= flt 1) (= flt 2))`,
      `            ${orExpr(e06B, e06M)}`,
      "        )",
      "        (var mlim (conf-get 'l-temp-motor-start))",
      "        (if (or (> (get-temp-mot) mlim) (and (= dual_enable 1) (> slave-id 0) (> (canget-temp-motor slave-id) mlim)) (= flt 6))",
      `            ${orExpr(e07B, e07M)}`,
      "        )",
      `        (if (not (app-adc-range-ok)) ${orExpr(e08B, e08M)})`,
      "        (if (or (> (get-temp-fet) fet-temp-limit) (and (= dual_enable 1) (> slave-id 0) (> (canget-temp-fet slave-id) fet-temp-limit)) (= flt 5))",
      `            ${orExpr(e09B, e09M)}`,
      "        )",
      `        (if (and (= dual_enable 1) (> slave-id 0) (>= p12-raw 3)) ${orExpr(dualB, dualM)})`,
      `        (if (and (= blinker_enable 1) (or (= blinker 1) (= blinker 3))) ${orExpr(blinkLB, blinkLM)})`,
      `        (if (and (= blinker_enable 1) (or (= blinker 2) (= blinker 3))) ${orExpr(blinkRB, blinkRM)})`,
      ""
    ].join(eol);

    out = out.replace(/[ \t]*;;; Display Indicators[\s\S]*?(?=[ \t]*;;; Obfuscate \+ CRC \+ Send)/, block + eol);
    return out;
  }

  function readLispFormValues() {
    const vals = {};
    const arrMap = new Map();
    qsa("[data-lisp-arr]").forEach((el) => {
      const key = el.getAttribute("data-lisp-arr");
      const idx = Number(el.getAttribute("data-lisp-idx"));
      if (!arrMap.has(key)) arrMap.set(key, []);
      const raw = el.value.trim();
      arrMap.get(key)[idx] = raw === "" ? NaN : Number(raw);
    });
    for (const [k, arr] of arrMap.entries()) {
      if (k === "brake-max-arr" || k === "brake-ramp-arr" || k === "brake-exp-arr") {
        arr[0] = 0;
      }
      vals[k] = arr;
    }

    qsa("[data-lisp-key]").forEach((el) => {
      const key = el.getAttribute("data-lisp-key");
      if (key === "gear-key") {
        vals[key] = el.value.trim();
      } else if (key === "slave-id") {
        const dualEl = $("lispDualToggle");
        if (dualEl && !dualEl.checked) {
          vals[key] = 0;
        } else {
          const raw = el.value.trim();
          vals[key] = raw === "" ? NaN : Number(raw);
        }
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

  function parseGearKey(raw) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) return { gears: [], invalid: false };
    // Split on separators first; if a token is multiple digits (e.g. "12323"), split into single digits
    const tokens = cleaned.split(/[\s,;.\-]+/).filter(Boolean);
    const gears = [];
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) {
        for (const ch of tok) {
          const n = Number(ch);
          if (n < 1 || n > 3) return { gears: [], invalid: true };
          gears.push(n);
        }
      } else {
        return { gears: [], invalid: true };
      }
    }
    return { gears, invalid: false };
  }

  function validateLispForm(vals) {
    const checkArr = (key, min, max, minFromIdx1 = min) => {
      const arr = vals[key];
      if (!Array.isArray(arr) || arr.length !== 6) return `${key}: 6 values expected.`;
      for (let i = 0; i < 6; i++) {
        const lo = i === 0 ? min : minFromIdx1;
        if (!Number.isInteger(arr[i]) || arr[i] < lo || arr[i] > max) {
          return `${key}[${i}]: ${lang === "de" ? `Ganzzahl ${lo}–${max} erforderlich.` : `Integer ${lo}–${max} required.`}`;
        }
      }
      return null;
    };

    const arrErr =
      checkArr("prof-kmh", 1, 255) ||
      checkArr("prof-rear", 0, 255) ||
      checkArr("prof-front", 0, 255) ||
      checkArr("brake-max-arr", 0, 100) ||
      checkArr("brake-ramp-arr", 0, 255, 1) ||
      checkArr("brake-exp-arr", 0, 255, 1);
    if (arrErr) return arrErr;

    if (!Number.isInteger(vals["slave-id"]) || vals["slave-id"] < 0 || vals["slave-id"] > 254) {
      return lang === "de"
        ? "slave-id: Gültige CAN-ID (0–254) angeben."
        : "slave-id: Enter a valid CAN ID (0–254).";
    }
    if (!Number.isFinite(vals["brake-min-frac"]) || vals["brake-min-frac"] < 0 || vals["brake-min-frac"] > 1) {
      return lang === "de"
        ? "brake-min-frac: Wert zwischen 0.00 und 1.00 angeben."
        : "brake-min-frac: Enter a value between 0.00 and 1.00.";
    }
    if (lispDefinesKeys.has("gear-key")) {
      const gk = parseGearKey(vals["gear-key"]);
      const gears = gk.gears;
      if (gk.invalid || gears.length === 0) {
        return lang === "de"
          ? "gear-key: Gültige Gänge 1–3 angeben (mit oder ohne Leerzeichen)."
          : "gear-key: Enter valid gears 1–3 (with or without spaces).";
      }
      for (let i = 1; i < gears.length; i++) {
        if (gears[i] === gears[i - 1]) {
          return lang === "de"
            ? `gear-key: Keine gleichen Gänge direkt hintereinander (${gears[i - 1]} ${gears[i]}) – nur Gangwechsel werden erkannt.`
            : `gear-key: No identical consecutive gears (${gears[i - 1]} ${gears[i]}) — only gear transitions are recorded.`;
        }
        if (Math.abs(gears[i] - gears[i - 1]) > 1) {
          return lang === "de"
            ? `gear-key: Kein direkter Sprung zwischen 1 und 3 (${gears[i - 1]} → ${gears[i]}) – Display schaltet immer über 2.`
            : `gear-key: No direct jump between 1 and 3 (${gears[i - 1]} → ${gears[i]}) — display always steps through 2.`;
        }
      }
    }
    for (const k of ["p06", "p07", "adc-threshold", "adc-hold-exit-time"]) {
      if (!lispDefinesKeys.has(k)) continue;
      if (!Number.isFinite(vals[k]) || vals[k] <= 0) {
        return `${k}: ${lang === "de" ? "Muss größer als 0 sein." : "Must be greater than 0."}`;
      }
    }
    return null;
  }

  function formatLispReplacement(key, val) {
    if (Array.isArray(val)) {
      return `[${val.map((n) => Math.trunc(n)).join(" ")}]`;
    }
    if (key === "gear-key") {
      const { gears } = parseGearKey(val);
      return `[${gears.join(" ")}]`;
    }
    if (key === "fet-temp-limit") {
      return Number.isInteger(val) ? val.toFixed(1) : String(val);
    }
    if (key === "slave-id" || key === "p06" || key === "p07" ||
      key === "dual_enable" || key === "adc2-active-low" || key === "prog_brake_enable" ||
      key === "boot_sound" || key === "unlock_sound" ||
      key === "send_speed_can" || key === "blinker_enable") {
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
    return { error: null, text: applyDevProtoPatches(outLines.join(eol)) };
  }

  function updateRangeVisuals() {
    qsa("input[type='range'].ui-range").forEach((el) => {
      const min = Number(el.min || 0);
      const max = Number(el.max || 100);
      const val = Number(el.value || 0);
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
      el.style.setProperty("--pct", `${pct.toFixed(1)}%`);

      const fmt = el.getAttribute("data-fmt");
      let txt = String(val);
      if (fmt === "pct") txt = `${Math.round(val)} %`;
      else if (fmt === "frac") txt = `${Math.round(val * 100)} %`;
      else if (fmt === "sec") txt = `${(val / 100).toFixed(2)} s`;
      else if (fmt === "exp") txt = (val / 10).toFixed(1);

      const cell = el.closest(".range-cell");
      const out = cell ? cell.querySelector(".range-val") : document.querySelector(`[data-val-for="${el.getAttribute("data-lisp-key")}"]`);
      if (out) out.textContent = txt;
    });
  }

  function syncSingleMotorUi() {
    const dualEl = $("lispDualToggle");
    const slaveEl = document.querySelector('[data-lisp-key="slave-id"]');
    const single = dualEl ? !dualEl.checked : false;
    const loaded = Boolean(lispSourceText);
    const frontInputs = qsa('input[data-lisp-arr="prof-front"]');

    if (single && !isSingleMotor) {
      if (slaveEl && Number(slaveEl.value) > 0) savedSlaveId = slaveEl.value;
      if (slaveEl) slaveEl.value = "0";
      const cur = frontInputs.map((el) => el.value);
      if (cur.some((v) => Number(v) > 0)) savedFrontValues = cur;
      frontInputs.forEach((el) => { el.value = "0"; });
      isSingleMotor = true;
    } else if (!single && isSingleMotor) {
      if (slaveEl) slaveEl.value = savedSlaveId || "61";
      if (savedFrontValues && savedFrontValues.length === frontInputs.length) {
        frontInputs.forEach((el, i) => { el.value = savedFrontValues[i]; });
      }
      isSingleMotor = false;
    } else if (!single && slaveEl && Number(slaveEl.value) > 0) {
      savedSlaveId = slaveEl.value;
    }

    if (slaveEl) slaveEl.disabled = !loaded || single;

    frontInputs.forEach((el) => {
      el.disabled = !loaded || single;
      const wrap = el.closest(".input-unit-wrap");
      if (wrap) wrap.classList.toggle("is-disabled", !loaded || single);
    });

    return single;
  }

  function renderProfileSplits(vals = readLispFormValues()) {
    const kmh = vals["prof-kmh"] || [];
    const rear = vals["prof-rear"] || [];
    const front = vals["prof-front"] || [];
    const single = !vals["slave-id"] || vals["slave-id"] <= 0;
    const gearNamesDe = ["Gang 1", "Gang 2", "Gang 3", "S-Gang 1", "S-Gang 2", "S-Gang 3"];
    const gearNamesEn = ["Gear 1", "Gear 2", "Gear 3", "S-Gear 1", "S-Gear 2", "S-Gear 3"];
    const gNames = lang === "de" ? gearNamesDe : gearNamesEn;
    const speedWarns = [];
    const splitWarns = [];

    qsa("tr.prof-row[data-prof-idx]").forEach((tr) => {
      const idx = Number(tr.getAttribute("data-prof-idx"));
      const k = Math.max(0, Number(kmh[idx]) || 0);
      const r = Math.max(0, Number(rear[idx]) || 0);
      const f = single ? 0 : Math.max(0, Number(front[idx]) || 0);
      const tot = r + f;
      if (idx <= 2 && k > 22) {
        speedWarns.push(`${gNames[idx]} (${k} km/h)`);
      }
      if (!single && f > r && f > 0) {
        splitWarns.push(`${gNames[idx]} (${f} A > ${r} A)`);
      }
      const lbl = tr.querySelector(`[data-split-lbl="${idx}"]`);
      if (single) {
        if (lbl) lbl.innerHTML = `<span class="r">Single-Motor</span> &middot; ${Math.round(r)} A`;
        return;
      }
      if (tot <= 0) {
        if (lbl) lbl.textContent = "0 A";
        return;
      }
      const rPct = Math.round((r / tot) * 100);
      const fPct = 100 - rPct;
      if (lbl) {
        lbl.innerHTML = `<span class="r">${rPct}% R</span> / <span class="f">${fPct}% F</span> &middot; &Sigma; ${Math.round(tot)} A`;
      }
    });

    const warnBox = $("profWarnBox");
    if (warnBox) {
      const msgs = [];
      if (speedWarns.length) {
        msgs.push(
          lang === "de"
            ? `Hinweis (NORMAL > 22 km/h): ${speedWarns.join(", ")} — außerhalb des eKFV-Bereichs.`
            : `Note (NORMAL > 22 km/h): ${speedWarns.join(", ")} — above standard street limit.`
        );
      }
      if (splitWarns.length) {
        msgs.push(
          lang === "de"
            ? `Hinweis (Front-Strom > Rear-Strom): ${splitWarns.join(", ")} — kann beim Beschleunigen zum Durchdrehen am Vorderrad führen.`
            : `Note (Front current > Rear current): ${splitWarns.join(", ")} — may cause front wheel spin under acceleration.`
        );
      }
      if (msgs.length) {
        warnBox.innerHTML = msgs.map((m) => `<div>&#9888; ${m}</div>`).join("");
        warnBox.classList.remove("hidden");
      } else {
        warnBox.classList.add("hidden");
        warnBox.innerHTML = "";
      }
    }
  }

  function renderBrakeCurveBg(vals = readLispFormValues()) {
    const svg = $("brakeCurveBg");
    if (!svg) return;
    const maxArr = vals["brake-max-arr"] || [0, 45, 65, 80, 100, 100];
    const rampArr = vals["brake-ramp-arr"] || [0, 100, 85, 70, 55, 35];
    const expArr = vals["brake-exp-arr"] || [0, 25, 22, 20, 18, 14];
    const minFracRaw = Number(vals["brake-min-frac"]);
    const minFrac = Number.isFinite(minFracRaw) ? Math.max(0, Math.min(1, minFracRaw)) : 0.12;

    const W = 1000, H = 360;
    const padL = 212, padR = 44, padT = 92, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let maxRampSec = 1.0;
    for (let i = 1; i <= 5; i++) {
      const r = Number(rampArr[i]);
      if (Number.isFinite(r) && r / 100 > maxRampSec) maxRampSec = r / 100;
    }
    const tMax = Math.max(1.15, maxRampSec * 1.15);

    const parts = [
      `<defs>
        <linearGradient id="brakeFillActive" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f2741f" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#f2741f" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="brakeFillSoft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f2741f" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#f2741f" stop-opacity="0.0"/>
        </linearGradient>
      </defs>`,
    ];

    // Horizontal grid lines & % scale (0%, 25%, 50%, 75%, 100%)
    for (const pct of [0, 0.25, 0.5, 0.75, 1.0]) {
      const y = (padT + (1 - pct) * plotH).toFixed(1);
      parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="4 6"/>`);
      parts.push(`<text x="${W - padR + 8}" y="${(Number(y) + 4).toFixed(1)}" fill="rgba(255,255,255,0.52)" font-size="11" font-family="ui-monospace, monospace">${Math.round(pct * 100)}%</text>`);
    }

    // Time axis ticks at bottom (0.0s, 0.5s, 1.0s, ...)
    for (let t = 0; t <= tMax + 0.001; t += 0.5) {
      const x = (padL + (t / tMax) * plotW).toFixed(1);
      parts.push(`<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>`);
      parts.push(`<text x="${x}" y="${H - 6}" fill="rgba(255,255,255,0.48)" font-size="11" font-family="ui-monospace, monospace" text-anchor="${t === 0 ? "start" : "middle"}">${t.toFixed(1)}s</text>`);
    }

    // Initial bite (Start-Bremskraft) reference line
    if (minFrac > 0) {
      const sy = (padT + (1 - minFrac) * plotH).toFixed(1);
      parts.push(`<line x1="${padL}" y1="${sy}" x2="${W - padR}" y2="${sy}" stroke="rgba(242, 116, 31, 0.55)" stroke-width="1.2" stroke-dasharray="3 4"/>`);
      parts.push(`<rect x="${padL + 2}" y="${(Number(sy) - 18).toFixed(1)}" width="72" height="15" rx="3" fill="rgba(13, 13, 16, 0.88)"/>`);
      parts.push(`<text x="${padL + 6}" y="${(Number(sy) - 7).toFixed(1)}" fill="#ff9d52" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">Start ${Math.round(minFrac * 100)}%</text>`);
    }

    const order = [1, 2, 3, 4, 5];
    if (activeBrakeP11 >= 1 && activeBrakeP11 <= 5) {
      order.sort((a, b) => (a === activeBrakeP11 ? 1 : b === activeBrakeP11 ? -1 : a - b));
    }

    const STEPS = 64;
    for (const p11 of order) {
      const mf = Math.max(0, Math.min(100, Number(maxArr[p11]) || 0)) / 100;
      const rs = Math.max(0.01, (Number(rampArr[p11]) || 1) / 100);
      const ev = Math.max(0.1, (Number(expArr[p11]) || 10) / 10);
      const sf = Math.min(minFrac, mf);

      const pts = [];
      for (let s = 0; s <= STEPS; s++) {
        const t = (s / STEPS) * tMax;
        const p = Math.min(1, t / rs);
        const fr = sf + (mf - sf) * Math.pow(p, ev);
        const x = padL + (t / tMax) * plotW;
        const y = padT + (1 - fr) * plotH;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }

      const isActive = activeBrakeP11 === p11;
      const hasFocus = activeBrakeP11 >= 1 && activeBrakeP11 <= 5;
      const stroke = isActive
        ? "#ff8533"
        : hasFocus
          ? "rgba(242, 116, 31, 0.14)"
          : `rgba(242, 116, 31, ${(0.18 + p11 * 0.09).toFixed(2)})`;
      const strokeW = isActive ? 3.2 : 1.8;

      if (isActive || (!hasFocus && p11 === 5)) {
        const areaPts = `${padL.toFixed(1)},${(padT + plotH).toFixed(1)} ${pts.join(" ")} ${(padL + plotW).toFixed(1)},${(padT + plotH).toFixed(1)}`;
        parts.push(`<polygon points="${areaPts}" fill="url(#${isActive ? "brakeFillActive" : "brakeFillSoft"})"/>`);
      }

      parts.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"/>`);

      const rx = padL + (Math.min(rs, tMax) / tMax) * plotW;
      const ry = padT + (1 - mf) * plotH;
      if (isActive) {
        parts.push(`<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="5.5" fill="#ff8533" stroke="#0d0d10" stroke-width="2"/>`);
        parts.push(`<text x="${Math.min(W - padR - 36, rx + 8).toFixed(1)}" y="${Math.max(padT + 12, ry - 6).toFixed(1)}" fill="#ff9d52" font-size="11" font-weight="700" font-family="ui-monospace, monospace">P11=${p11}</text>`);
      } else if (!hasFocus) {
        parts.push(`<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="3" fill="${stroke}"/>`);
      }
    }

    svg.innerHTML = parts.join("");
    qsa("[data-bit-end]").forEach((el) => {
      const k = el.getAttribute("data-bit-end");
      const inp = document.querySelector(`[data-dev-key="${k}"]`);
      const v = inp ? Math.trunc(Number(inp.value)) : NaN;
      el.textContent = Number.isFinite(v) ? `\u2013${v + 2}` : "";
    });
  }

  function renderGearKeyValidation(vals = readLispFormValues()) {
    const box = $("gearKeyMsg");
    const inp = document.querySelector('[data-lisp-key="gear-key"]');
    const field = inp?.closest(".field");
    if (!box) return;
    if (lispSourceText && !lispDefinesKeys.has("gear-key")) {
      if (field) field.style.display = "none";
      if (inp) inp.classList.remove("input-err");
      box.className = "field-hint hidden";
      box.textContent = "";
      return;
    }
    if (field) field.style.display = "";
    const raw = (vals["gear-key"] || "").trim();
    if (!raw) {
      box.className = "field-hint err";
      box.textContent = lang === "de"
        ? "Bitte mindestens eine Gang-Folge (1–3) angeben."
        : "Enter at least one gear sequence (1–3).";
      if (inp) inp.classList.add("input-err");
      return;
    }
    const gk = parseGearKey(raw);
    if (gk.invalid) {
      box.className = "field-hint err";
      box.textContent = lang === "de"
        ? "Nur Gänge 1, 2 oder 3 erlaubt (mit oder ohne Leerzeichen)."
        : "Only gears 1, 2, or 3 allowed (with or without spaces).";
      if (inp) inp.classList.add("input-err");
      return;
    }
    const gears = gk.gears;
    for (let i = 1; i < gears.length; i++) {
      if (gears[i] === gears[i - 1]) {
        box.className = "field-hint err";
        box.textContent = lang === "de"
          ? `Ungültig (${gears[i - 1]} ${gears[i]}): Keine gleichen Gänge direkt hintereinander.`
          : `Invalid (${gears[i - 1]} ${gears[i]}): No identical consecutive gears.`;
        if (inp) inp.classList.add("input-err");
        return;
      }
      if (Math.abs(gears[i] - gears[i - 1]) > 1) {
        box.className = "field-hint err";
        box.textContent = lang === "de"
          ? `Ungültig (${gears[i - 1]} → ${gears[i]}): Kein direkter Sprung 1 ↔ 3 möglich (immer über 2).`
          : `Invalid (${gears[i - 1]} → ${gears[i]}): Cannot jump 1 ↔ 3 directly (always via 2).`;
        if (inp) inp.classList.add("input-err");
        return;
      }
    }
    if (inp) inp.classList.remove("input-err");
    if (gears.length < 4) {
      box.className = "field-hint warn";
      box.textContent = lang === "de"
        ? `Hinweis: Nur ${gears.length} Schritt(e) – sehr kurz, Risiko für versehentliches Entsperren.`
        : `Note: Only ${gears.length} step(s) — very short, risk of accidental unlock.`;
      return;
    }
    box.className = "field-hint hidden";
    box.textContent = "";
  }

  let activeDevRow = null;

  function renderDevLinks() {
    const card = $("lispDevCard");
    const svg = $("devLinksSvg");
    const wrap = svg?.parentElement;
    if (!card || !svg || !wrap || card.classList.contains("hidden")) return;

    const wRect = wrap.getBoundingClientRect();
    const W = wrap.scrollWidth || wRect.width;
    const H = wrap.scrollHeight || wRect.height;
    if (W < 200 || H < 50) return;

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    // Collect row center Y coordinates & their current (dir, byte)
    const rows = new Map();
    const byteGroups = new Map();
    qsa("tr[data-dev-row]", wrap).forEach((tr) => {
      const id = tr.getAttribute("data-dev-row");
      const dir = tr.getAttribute("data-dev-dir") || "esc";
      const r = tr.getBoundingClientRect();
      const y = (r.top - wRect.top) + r.height / 2;
      const byteInp = tr.querySelector('input[data-dev-key$="-byte"]');
      const bVal = byteInp && byteInp.value.trim() !== "" ? Number(byteInp.value) : null;
      rows.set(id, { id, dir, y, byte: bVal });
      if (bVal !== null && Number.isFinite(bVal)) {
        const gk = `${dir}:${bVal}`;
        if (!byteGroups.has(gk)) byteGroups.set(gk, { dir, byte: bVal, members: [] });
        byteGroups.get(gk).members.push(id);
      }
    });

    const parts = [];
    const hasHover = Boolean(activeDevRow);

    // 1) Shared-Byte vertical bus rails on the LEFT side
    const multiGroups = [...byteGroups.values()]
      .filter((g) => g.members.length >= 2)
      .sort((a, b) => a.byte - b.byte);

    const busColorsEsc = ["#ef4444", "#f59e3d", "#f2741f", "#fb7185"];
    const busColorsDisp = ["#38bdf8", "#22d3ee", "#818cf8", "#34d399"];
    let escIdx = 0, dispIdx = 0;
    const leftEdge = 86;
    const laneStep = 22;

    multiGroups.forEach((g, gi) => {
      const color = g.dir === "esc"
        ? busColorsEsc[escIdx++ % busColorsEsc.length]
        : busColorsDisp[dispIdx++ % busColorsDisp.length];
      const ys = g.members.map((id) => rows.get(id).y).sort((a, b) => a - b);
      const yMin = ys[0], yMax = ys[ys.length - 1];
      const xBus = Math.max(14, leftEdge - 14 - gi * laneStep);
      const xStub = leftEdge;
      const isHot = hasHover && g.members.includes(activeDevRow);
      const op = !hasHover ? 0.42 : (isHot ? 0.95 : 0.12);
      const sw = isHot ? 2.4 : 1.5;

      parts.push(`<line x1="${xBus}" y1="${yMin.toFixed(1)}" x2="${xBus}" y2="${yMax.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"/>`);
      for (const y of ys) {
        parts.push(`<line x1="${xBus}" y1="${y.toFixed(1)}" x2="${xStub}" y2="${y.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"/>`);
        parts.push(`<circle cx="${xStub}" cy="${y.toFixed(1)}" r="${isHot ? 3.5 : 2.6}" fill="${color}" fill-opacity="${Math.min(1, op + 0.25)}"/>`);
      }
      const yMid = ((yMin + yMax) / 2);
      parts.push(`<rect x="${xBus - 11}" y="${(yMid - 8).toFixed(1)}" width="22" height="16" rx="4" fill="#121214" stroke="${color}" stroke-opacity="${op}" stroke-width="1"/>`);
      parts.push(`<text x="${xBus}" y="${(yMid + 3.5).toFixed(1)}" fill="${color}" fill-opacity="${Math.min(1, op + 0.35)}" font-size="9.5" font-weight="800" font-family="ui-monospace, monospace" text-anchor="middle">B${g.byte}</text>`);
    });

    // 2) Functional logic links (curved dashed arcs on the RIGHT side)
    const logicLinks = [
      { from: "lbtn", to: "light", color: "#fbbf24" },
      { from: "p12", to: "dual", color: "#38bdf8" },
      { from: "p11", to: "brake", color: "#22c55e" },
    ];
    const logicBaseX = W - 16;
    logicLinks.forEach((lk, li) => {
      const a = rows.get(lk.from), b = rows.get(lk.to);
      if (!a || !b) return;
      const isHot = hasHover && (activeDevRow === lk.from || activeDevRow === lk.to);
      const op = !hasHover ? 0.42 : (isHot ? 0.95 : 0.12);
      const sw = isHot ? 2.4 : 1.5;
      const xEdge = logicBaseX - li * 16;
      const xCtrl = xEdge - 22;
      const d = `M ${xEdge} ${a.y.toFixed(1)} C ${xCtrl} ${a.y.toFixed(1)}, ${xCtrl} ${b.y.toFixed(1)}, ${xEdge} ${b.y.toFixed(1)}`;
      parts.push(`<path d="${d}" fill="none" stroke="${lk.color}" stroke-width="${sw}" stroke-opacity="${op}" stroke-dasharray="4 3"/>`);
      parts.push(`<circle cx="${xEdge}" cy="${a.y.toFixed(1)}" r="${isHot ? 3.5 : 2.6}" fill="${lk.color}" fill-opacity="${Math.min(1, op + 0.3)}"/>`);
      parts.push(`<circle cx="${xEdge}" cy="${b.y.toFixed(1)}" r="${isHot ? 3.5 : 2.6}" fill="${lk.color}" fill-opacity="${Math.min(1, op + 0.3)}"/>`);
    });

    svg.innerHTML = parts.join("");
    qsa("[data-bit-end]").forEach((el) => {
      const k = el.getAttribute("data-bit-end");
      const inp = document.querySelector(`[data-dev-key="${k}"]`);
      const v = inp ? Math.trunc(Number(inp.value)) : NaN;
      el.textContent = Number.isFinite(v) ? `\u2013${v + 2}` : "";
    });
  }

  function renderDevValidation() {
    const card = $("lispDevCard");
    const box = $("devWarnBox");
    if (!card || !box) return;

    const reservedEsc = new Set([0, 1, 7, 8, 14]);
    const reservedDisp = new Set([0, 1, 4, 14]);
    const bitMap = new Map(); // "dir:byte:bit" -> [{ label, byteInp, bitInp }]
    const errs = [];
    const badInputs = new Set();

    qsa("tr[data-dev-row]", card).forEach((tr) => {
      const id = tr.getAttribute("data-dev-row");
      const dir = tr.getAttribute("data-dev-dir") || "esc";
      const label = (tr.querySelector("td")?.textContent || id).replace(/\s+(ESC|Disp)\s*→\s*(Disp|ESC)/, "").trim();
      const byteInp = tr.querySelector('input[data-dev-key$="-byte"]');
      const bitInp = tr.querySelector('input[data-dev-bit], input[data-dev-key="p11-bit"], input[data-dev-key="p12-bit"]');
      if (byteInp) byteInp.classList.remove("input-err");
      if (bitInp) bitInp.classList.remove("input-err");

      const b = byteInp && byteInp.value.trim() !== "" ? Math.trunc(Number(byteInp.value)) : NaN;
      if (!Number.isFinite(b)) return;

      const isRes = dir === "esc" ? reservedEsc.has(b) : reservedDisp.has(b);
      if (isRes) {
        if (byteInp) badInputs.add(byteInp);
        errs.push(
          lang === "de"
            ? `${label}: Byte ${b} (${dir === "esc" ? "esc-pkt" : "disp-pkt"}) ist reserviert.`
            : `${label}: Byte ${b} (${dir === "esc" ? "esc-pkt" : "disp-pkt"}) is reserved.`
        );
      }

      let bits = [];
      if (id === "p06" || id === "p07") {
        bits = [0, 1, 2, 3, 4, 5, 6, 7];
      } else if (id === "p11" || id === "p12") {
        const s = bitInp && bitInp.value.trim() !== "" ? Math.trunc(Number(bitInp.value)) : NaN;
        if (Number.isFinite(s) && s >= 0 && s <= 5) bits = [s, s + 1, s + 2];
        else if (bitInp) {
          badInputs.add(bitInp);
          errs.push(`${label}: Start-Bit muss zwischen 0 und 5 liegen.`);
        }
      } else if (bitInp) {
        const s = bitInp.value.trim() !== "" ? Math.trunc(Number(bitInp.value)) : NaN;
        if (Number.isFinite(s) && s >= 0 && s <= 7) bits = [s];
        else {
          badInputs.add(bitInp);
          errs.push(`${label}: Bit muss zwischen 0 und 7 liegen.`);
        }
      }

      for (const bit of bits) {
        const k = `${dir}:${b}:${bit}`;
        if (!bitMap.has(k)) bitMap.set(k, []);
        bitMap.get(k).push({ label, byteInp, bitInp, dir, byte: b, bit });
      }
    });

    const seenPair = new Set();
    for (const entries of bitMap.values()) {
      if (entries.length < 2) continue;
      entries.forEach((e) => {
        if (e.byteInp) badInputs.add(e.byteInp);
        if (e.bitInp) badInputs.add(e.bitInp);
      });
      const names = [...new Set(entries.map((e) => e.label))];
      const key = `${entries[0].dir}:${entries[0].byte}:${names.join("+")}`;
      if (!seenPair.has(key)) {
        seenPair.add(key);
        errs.push(
          lang === "de"
            ? `Konflikt Byte ${entries[0].byte} / Bit ${entries[0].bit} (${entries[0].dir === "esc" ? "ESC → Disp" : "Disp → ESC"}): ${names.join(" & ")}`
            : `Conflict Byte ${entries[0].byte} / Bit ${entries[0].bit} (${entries[0].dir === "esc" ? "ESC → Disp" : "Disp → ESC"}): ${names.join(" & ")}`
        );
      }
    }

    badInputs.forEach((inp) => inp.classList.add("input-err"));
    if (errs.length > 0) {
      box.innerHTML = errs.map((e) => `<div>&#9888; ${e}</div>`).join("");
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
      box.innerHTML = "";
    }
  }

  function refreshLispPreview() {
    syncSingleMotorUi();
    updateRangeVisuals();
    renderProfileSplits();
    renderGearKeyValidation();
    renderDevLinks();
    renderDevValidation();
    const brakeCard = $("lispBrakeCard");
    const brakeToggle = document.querySelector('[data-lisp-bool="prog_brake_enable"]');
    if (brakeCard && brakeToggle) {
      const enabled = brakeToggle.checked;
      brakeCard.classList.toggle("card-dim", !enabled);
      const loaded = Boolean(lispSourceText);
      qsa("#lispBrakeCard input").forEach((el) => { el.disabled = !loaded || !enabled; });
      if (!enabled) activeBrakeP11 = null;
    }
    renderBrakeCurveBg();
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
    const cutIdx = lines.findIndex((l) => /^;;;\s*Internals\b|Stuff below this line/i.test(l));
    const head = lines.slice(0, cutIdx > 0 ? cutIdx + 1 : 80);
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
      lispSourceLabel = "GitHub";
      lispFetching = false;
      parseLispToForm(text);
      const brakeToggle = document.querySelector('[data-lisp-bool="prog_brake_enable"]');
      if (brakeToggle) {
        brakeToggle.checked = false;
        refreshLispPreview();
      }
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

  function loadLispFromFile(file) {
    const readerFile = new FileReader();
    readerFile.onload = () => {
      lispSourceText = String(readerFile.result || "");
      lispSourceLabel = file.name || "Local";
      parseLispToForm(lispSourceText);
      showToast(
        lang === "de" ? `${lispSourceLabel} geladen` : `Loaded ${lispSourceLabel}`,
        "ok"
      );
    };
    readerFile.readAsText(file);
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
      .catch(() => { });

    // Tabs + URL hash / ?tab= deep-linking (#install, #config, #diag, #lisp)
    const VALID_TABS = new Set(["install", "config", "diag", "lisp"]);
    function activateTab(target, updateUrl = true) {
      if (!VALID_TABS.has(target)) return;
      qsa(".tab-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === target));
      qsa(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
      if (updateUrl && location.hash !== `#${target}`) {
        history.replaceState(null, "", `#${target}`);
      }
      if (target === "lisp" && !lispSourceText && !lispFetching) {
        fetchLispFromGithub(false);
      }
    }

    qsa(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activateTab(btn.getAttribute("data-tab"), true);
      });
    });

    const getTabFromUrl = () => {
      const q = new URLSearchParams(location.search).get("tab");
      const h = location.hash.replace(/^#/, "").toLowerCase();
      if (VALID_TABS.has(h)) return h;
      if (q && VALID_TABS.has(q.toLowerCase())) return q.toLowerCase();
      return null;
    };

    window.addEventListener("hashchange", () => {
      const t = getTabFromUrl();
      if (t) activateTab(t, false);
    });

    const initialTab = getTabFromUrl();
    if (initialTab) activateTab(initialTab, false);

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

    $("btnStatusOnce").addEventListener("click", () => sendLine(JSON.stringify({ cmd: "getStatus" })).catch(() => { }));
    $("btnPollToggle").addEventListener("click", () => {
      if (pollTimer) {
        stopPolling();
      } else {
        sendLine(JSON.stringify({ cmd: "getStatus" })).catch(() => { });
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
    $("btnLispLocal").addEventListener("click", () => $("lispFile").click());
    $("lispFile").addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (f) loadLispFromFile(f);
      ev.target.value = "";
    });
    $("btnLispDownload").addEventListener("click", downloadLispScript);
    const dlBottomBtn = $("btnLispDownloadBottom");
    if (dlBottomBtn) dlBottomBtn.addEventListener("click", downloadLispScript);
    const copyBtn = $("btnLispCopy");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const text = ($("lispPreview")?.textContent || "").trim();
        if (!text || !lispSourceText) return;
        try {
          await navigator.clipboard.writeText(text);
          showToast(lang === "de" ? "User-Settings-Block in Zwischenablage kopiert" : "User-Settings block copied to clipboard", "ok");
        } catch {
          showToast(lang === "de" ? "Kopieren fehlgeschlagen" : "Copy failed", "err");
        }
      });
    }
    qsa("[data-lisp-arr], [data-lisp-key], [data-lisp-bool], [data-dev-key], [data-dev-bit]").forEach((el) => {
      el.addEventListener("input", refreshLispPreview);
      el.addEventListener("change", refreshLispPreview);
    });
    let fwClicks = 0;
    let fwClickTimer = null;
    const fwBadge = $("fwBadge");
    const devCard = $("lispDevCard");
    if (fwBadge && devCard) {
      fwBadge.addEventListener("click", () => {
        fwClicks++;
        clearTimeout(fwClickTimer);
        fwClickTimer = setTimeout(() => { fwClicks = 0; }, 2500);
        if (fwClicks >= 5) {
          fwClicks = 0;
          const willShow = devCard.classList.contains("hidden");
          devCard.classList.toggle("hidden", !willShow);
          if (willShow) {
            activateTab("lisp");
            devCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
            requestAnimationFrame(renderDevLinks);
            showToast(lang === "de" ? "Dev-Kachel freigeschaltet" : "Dev card unlocked", "ok");
          }
        }
      });
    }
    const devClose = $("btnDevClose");
    if (devClose && devCard) {
      devClose.addEventListener("click", () => devCard.classList.add("hidden"));
    }
    qsa("#lispDevCard tr[data-dev-row]").forEach((tr) => {
      const id = tr.getAttribute("data-dev-row");
      tr.addEventListener("mouseenter", () => { activeDevRow = id; renderDevLinks(); });
      tr.addEventListener("mouseleave", () => { activeDevRow = null; renderDevLinks(); });
    });
    window.addEventListener("resize", renderDevLinks);
    const dualToggle = $("lispDualToggle");
    if (dualToggle) {
      dualToggle.addEventListener("change", refreshLispPreview);
    }
    const gearKeyInput = document.querySelector('[data-lisp-key="gear-key"]');
    if (gearKeyInput) {
      gearKeyInput.addEventListener("blur", () => {
        const gk = parseGearKey(gearKeyInput.value);
        if (!gk.invalid && gk.gears.length > 0) {
          gearKeyInput.value = gk.gears.join(" ");
        }
      });
    }
    qsa("#lispBrakeCard tbody tr[data-p11]").forEach((tr) => {
      const idx = Number(tr.getAttribute("data-p11"));
      tr.addEventListener("mouseenter", () => {
        if ($("lispBrakeCard")?.classList.contains("card-dim")) return;
        activeBrakeP11 = idx;
        renderBrakeCurveBg();
      });
      tr.addEventListener("focusin", () => {
        if ($("lispBrakeCard")?.classList.contains("card-dim")) return;
        activeBrakeP11 = idx;
        renderBrakeCurveBg();
      });
    });
    const brakeCardEl = $("lispBrakeCard");
    if (brakeCardEl) {
      brakeCardEl.addEventListener("mouseleave", () => { activeBrakeP11 = null; renderBrakeCurveBg(); });
      brakeCardEl.addEventListener("focusout", (ev) => {
        if (!brakeCardEl.contains(ev.relatedTarget)) {
          activeBrakeP11 = null;
          renderBrakeCurveBg();
        }
      });
    }
    updateRangeVisuals();
    renderProfileSplits();
    renderBrakeCurveBg();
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
