

window.ENV = {
  SCRIPT_URL:       'https://script.google.com/macros/s/AKfycbxMq2GELUCi_rxrfwWRlTr836xEzi2jSLaJcpDpmR30H39DJQpMPTXW4Chbz-5babTlkg/exec',   // URL del Google Apps Script Web App
  SHEET_ID:         '1n3Pm-9iWdSswfko02QXK7izEMQo3Un8N0DbeD2EcPYc',   // ID del Google Spreadsheet
  DRIVE_FOLDER_ID:  '14hofbijojOy6JPUIGVSNjq2R0wQvHNwN',   // ID carpeta Drive comprobantes
  EMAIL_NOTIF:      'jazielarmandovargaschoque@gmail.com',   // Email notificaciones
  URL_PAGO:         'https://drive.google.com/file/d/1_hTcyMP7LjWxGsgNwBfFzG7arVXEC3bz/view?usp=sharing',   // URL o número QR de cobro
};

(function() {
  const map = {
    SCRIPT_URL:      'cfg_script_url',
    SHEET_ID:        'cfg_sheet_id',
    DRIVE_FOLDER_ID: 'cfg_drive_id',
    EMAIL_NOTIF:     'cfg_email',
    URL_PAGO:        'cfg_url_pago',
  };
  try {
    for (const [envKey, lsKey] of Object.entries(map)) {
      const val = localStorage.getItem(lsKey);
      if (val) window.ENV[envKey] = val;
    }
  } catch(e) {
    console.warn('[ENV] localStorage no disponible, usando valores por defecto.');
  }
})();