
function actualizarQrPreview() {
  const urlPago   = document.getElementById('cfg-url-pago')?.value || Storage.get('cfg_url_pago') || '';
  const previewEl = document.getElementById('qr-preview-config');
  if (!previewEl) return;

  if (!urlPago) {
    previewEl.innerHTML = `<div style="font-size:0.8rem;color:var(--ink-3);">Ingresa una URL de pago y guarda para ver el QR.</div>`;
    return;
  }

  const qrSvg = generarQRSvg(urlPago + '|CONFIG', 120);
  previewEl.innerHTML = `
    <div style="background:#fff;padding:6px;border-radius:8px;border:1px solid var(--border);display:inline-block;">
      ${qrSvg}
    </div>
    <div style="flex:1;">
      <div style="font-size:0.72rem;color:var(--ink-3);margin-bottom:4px;">Este QR representa tu URL de cobro:</div>
      <div style="font-size:0.78rem;color:var(--gold-dark);word-break:break-all;">${urlPago}</div>
      <div style="font-size:0.68rem;color:var(--ink-3);margin-top:4px;">Se mostrará a los clientes al reservar.</div>
    </div>`;
}


document.addEventListener('DOMContentLoaded', () => {
  setTimeout(actualizarQrPreview, 300);

  const cfgUrlPago = document.getElementById('cfg-url-pago');
  if (cfgUrlPago) {
    cfgUrlPago.addEventListener('input', () => {
      clearTimeout(cfgUrlPago._qrTimer);
      cfgUrlPago._qrTimer = setTimeout(actualizarQrPreview, 600);
    });
  }

  // Cuando se va a la página de config, actualizar el QR preview
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.page === 'config') {
        setTimeout(actualizarQrPreview, 200);
      }
    });
  });
});