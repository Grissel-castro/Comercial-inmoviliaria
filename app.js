
const Storage = (() => {
  let _mem = {};
  let _available = false;

  try {
    localStorage.setItem('__test__', '1');
    localStorage.removeItem('__test__');
    _available = true;
  } catch(e) {
    console.warn('[Storage] localStorage no disponible — usando memoria volátil.');
  }

  return {
    get(key) {
      try {
        if (_available) return localStorage.getItem(key);
      } catch(e) {}
      return _mem[key] !== undefined ? _mem[key] : null;
    },
    set(key, val) {
      try {
        if (_available) { localStorage.setItem(key, val); return; }
      } catch(e) {}
      _mem[key] = val;
    },
    remove(key) {
      try {
        if (_available) { localStorage.removeItem(key); return; }
      } catch(e) {}
      delete _mem[key];
    },
    getJSON(key, fallback = []) {
      try {
        const raw = this.get(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch(e) { return fallback; }
    },
    setJSON(key, val) {
      this.set(key, JSON.stringify(val));
    }
  };
})();

// ── CONFIGURACIÓN GLOBAL ──
const CONFIG = {
  get scriptUrl() { return window.ENV?.SCRIPT_URL      || Storage.get('cfg_script_url') || ''; },
  get sheetId()   { return window.ENV?.SHEET_ID        || Storage.get('cfg_sheet_id')   || ''; },
  get driveId()   { return window.ENV?.DRIVE_FOLDER_ID || Storage.get('cfg_drive_id')   || ''; },
  get email()     { return window.ENV?.EMAIL_NOTIF     || Storage.get('cfg_email')       || ''; },
  get urlPago()   { return window.ENV?.URL_PAGO        || Storage.get('cfg_url_pago')    || ''; },
};

const PRECIO_POR_LUGAR = 1; // Bs por lugar reservado

// Estado global
let propiedades   = [];
let seleccionados = [];
let registrosData = [];

// ════════════════════════════════════
// NAVEGACIÓN
// ════════════════════════════════════
function showPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  const page = document.getElementById('page-' + id);
  if (page) page.classList.add('active');
  if (btn)  btn.classList.add('active');
  if (id === 'config')    cargarConfig();
  if (id === 'registros') cargarRegistros();
  if (id === 'catalogo')  renderCatalogo();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ════════════════════════════════════
// CARGA DESDE GOOGLE SHEETS
// ════════════════════════════════════
async function cargarPropiedades() {
  if (!CONFIG.scriptUrl) {
    propiedades = getPropiedadesDemo();
    renderCatalogo();
    actualizarStats();
    return;
  }
  mostrarSkeletons();
  try {
    const url  = CONFIG.scriptUrl + '?action=getPropiedades';
    const resp = await fetch(url);
    const data = await resp.json();
    propiedades = (data.propiedades && Array.isArray(data.propiedades))
      ? data.propiedades
      : getPropiedadesDemo();
  } catch (e) {
    propiedades = getPropiedadesDemo();
  }
  renderCatalogo();
  actualizarStats();
}

function getPropiedadesDemo() {
  return [
    { id:'P001', nombre:'Departamento Ejecutivo Tipo A', tipo:'alquiler', zona:'Zona Norte', precio:1800, moneda:'Bs', estado:'disponible', m2:75, habitaciones:2, banos:1, pisos:3, descripcion:'Departamento moderno con sala amplia, cocina equipada, dormitorios con closet empotrado. Acceso por portero 24h.', servicios:['Agua incluida','Parqueo','Seguridad 24h','Lavandería'], imagenes:[], contactoNombre:'Carlos Mendoza', contactoTelefono:'+591 70000001', ubicacionExacta:'Calle 15 Nº 485, Piso 3, Edificio Los Alisos' },
    { id:'P002', nombre:'Amplio Departamento Familiar', tipo:'alquiler', zona:'Zona Sur', precio:2500, moneda:'Bs', estado:'disponible', m2:110, habitaciones:3, banos:2, pisos:5, descripcion:'Espacioso departamento de 3 dormitorios ideal para familia. Terraza privada, sala comedor grande. Ascensor y doble parqueo.', servicios:['Ascensor','Doble parqueo','Portero','Gas centralizado','Áreas verdes'], imagenes:[], contactoNombre:'María Rojas', contactoTelefono:'+591 70000002', ubicacionExacta:'Av. Hernando Siles Nº 2340, Dpto 5B' },
    { id:'P003', nombre:'Studio Moderno Compacto', tipo:'alquiler', zona:'Zona Central', precio:1200, moneda:'Bs', estado:'disponible', m2:42, habitaciones:1, banos:1, pisos:2, descripcion:'Studio completamente amoblado, ideal para profesional o pareja. WiFi incluido, cocina integrada de acero inoxidable.', servicios:['Amoblado','WiFi incluido','Agua incluida','Vigilancia'], imagenes:[], contactoNombre:'Ana Torres', contactoTelefono:'+591 70000003', ubicacionExacta:'Calle Méndez Arcos Nº 122, Dpto 2A' },
    { id:'P004', nombre:'Casa Independiente con Jardín', tipo:'alquiler', zona:'Zona Oeste', precio:3200, moneda:'Bs', estado:'disponible', m2:180, habitaciones:4, banos:3, pisos:2, descripcion:'Casa independiente de 2 plantas con jardín privado, garaje para 2 autos, cuarto de servicio. Barrio tranquilo y residencial.', servicios:['Jardín privado','Garaje doble','Cuarto servicio','Alarma','Rejas eléctricas'], imagenes:[], contactoNombre:'Roberto Quispe', contactoTelefono:'+591 70000004', ubicacionExacta:'Calle Beni Nº 789, Urb. Los Pinos, Casa 12' },
    { id:'P005', nombre:'Departamento Vista Panorámica', tipo:'venta', zona:'Zona Norte', precio:185000, moneda:'$', estado:'disponible', m2:120, habitaciones:3, banos:2, pisos:8, descripcion:'Departamento de lujo en piso 8 con impresionante vista. Acabados premium, cocina italiana, baño principal con jacuzzi. Edificio con domótica.', servicios:['Vista panorámica','Jacuzzi','Domótica','Gimnasio','Salón de eventos','Triple parqueo'], imagenes:[], contactoNombre:'Sofía Vargas', contactoTelefono:'+591 70000005', ubicacionExacta:'Av. Arce Nº 3450, Torre Crystal, Piso 8, Dpto 801' },
    { id:'P006', nombre:'Departamento Residencial Zona Este', tipo:'venta', zona:'Zona Este', precio:95000, moneda:'$', estado:'disponible', m2:85, habitaciones:2, banos:2, pisos:4, descripcion:'Excelente departamento en piso 4. Dormitorios con closets, sala-comedor amplio, cocina semi-equipada. Apto para crédito bancario.', servicios:['Parqueo incluido','Cuarto útil','Portería','Gas natural'], imagenes:[], contactoNombre:'Luis Mamani', contactoTelefono:'+591 70000006', ubicacionExacta:'Av. Illimani Nº 1560, Edificio Inti, Dpto 4C' },
  ];
}

// ════════════════════════════════════
// CATÁLOGO — RENDER
// ════════════════════════════════════
let filtroActivo     = 'todos';
let filtroTipoActivo = 'todos';

function renderCatalogo(filtro = filtroActivo, tipo = filtroTipoActivo) {
  filtroActivo     = filtro;
  filtroTipoActivo = tipo;
  const grid = document.getElementById('catalogo-grid');
  if (!grid) return;

  let items = propiedades.slice();
  if (filtro !== 'todos') items = items.filter(p => p.estado === filtro);
  if (tipo !== 'todos')   items = items.filter(p => p.tipo   === tipo);

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🏠</div><div class="empty-state-text">Sin propiedades</div><div class="empty-state-sub">No hay propiedades con ese filtro.</div></div>`;
    return;
  }
  grid.innerHTML = items.map((p, i) => buildPropCard(p, i)).join('');
  actualizarStats();
}

function buildPropCard(p, delay = 0) {
  const isSelected = seleccionados.includes(p.id);
  const estadoBadgeClass = { disponible:'badge-disponible', reservado:'badge-reservado', arrendado:'badge-arrendado', vendido:'badge-vendido' }[p.estado] || 'badge-disponible';
  const estadoLabel = { disponible:'Disponible', reservado:'Reservado', arrendado:'Arrendado', vendido:'Vendido' }[p.estado] || p.estado;
  const tipoBadge   = p.tipo === 'alquiler' ? '<span class="badge badge-alquiler">Alquiler</span>' : '<span class="badge badge-venta">Venta</span>';
  const estadoBadge = `<span class="badge ${estadoBadgeClass}">${estadoLabel}</span>`;
  const precio      = p.moneda === '$' ? `$${Number(p.precio).toLocaleString()}` : `${Number(p.precio).toLocaleString()} Bs`;
  const periodo     = p.tipo === 'alquiler' ? '/mes' : '';
  const imgHtml     = p.imagenes && p.imagenes.length > 0
    ? `<img src="${p.imagenes[0]}" alt="${p.nombre}" loading="lazy">`
    : `<div class="prop-img-placeholder">🏢</div>`;
  const checkIcon   = `<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`;
  const canSelect   = p.estado === 'disponible';
  const selectBtn   = canSelect
    ? `<button class="btn btn-sm ${isSelected ? 'btn-danger' : 'btn-primary'}" onclick="event.stopPropagation(); toggleSeleccion('${p.id}')">${isSelected ? '✕ Quitar' : '+ Seleccionar'}</button>`
    : '';
  const serviciosTags = (p.servicios || []).slice(0, 4).map(s => `<span class="feature-tag">${s}</span>`).join('');

  return `
    <div class="prop-card ${isSelected ? 'selected-card' : ''}" id="card-${p.id}"
         onclick="abrirModal('${p.id}')"
         style="animation-delay: ${delay * 0.08}s">
      <div class="prop-img">
        ${imgHtml}
        <div class="prop-img-overlay"></div>
        <div class="prop-badges">${tipoBadge}${estadoBadge}</div>
        <div class="prop-select-check">${checkIcon}</div>
        <div class="prop-price-overlay">
          <div class="price">${precio}</div>
          ${periodo ? `<div class="price-period">${periodo}</div>` : ''}
        </div>
      </div>
      <div class="prop-body">
        <div class="prop-zone">${p.zona || 'Zona —'}</div>
        <div class="prop-name">${p.nombre}</div>
        <div class="prop-amenities">
          ${p.habitaciones ? `<div class="amenity"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 22v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8"/><path d="M3 14v-2a9 9 0 0 1 18 0v2"/></svg>${p.habitaciones} hab.</div>` : ''}
          ${p.banos ? `<div class="amenity"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><line x1="10" y1="5" x2="8" y2="7"/></svg>${p.banos} baño${p.banos > 1 ? 's' : ''}</div>` : ''}
          ${p.m2 ? `<div class="amenity"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>${p.m2}m²</div>` : ''}
          ${p.pisos ? `<div class="amenity"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>Piso ${p.pisos}</div>` : ''}
        </div>
        <div class="prop-features">${serviciosTags}</div>
        <div class="prop-description">${p.descripcion || ''}</div>
      </div>
      <div class="prop-actions">
        ${selectBtn}
        <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); abrirModal('${p.id}')">Ver todo</button>
      </div>
    </div>`;
}

function mostrarSkeletons() {
  const grid = document.getElementById('catalogo-grid');
  if (!grid) return;
  grid.innerHTML = [1,2,3].map(() => `
    <div class="skeleton">
      <div class="skeleton-img"></div>
      <div class="skeleton-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line"></div>
      </div>
    </div>`).join('');
}

function actualizarStats() {
  const total = propiedades.length;
  const disp  = propiedades.filter(p => p.estado === 'disponible').length;
  const alq   = propiedades.filter(p => p.tipo   === 'alquiler').length;
  const venta = propiedades.filter(p => p.tipo   === 'venta').length;
  setText('stat-total',   total);
  setText('stat-disp',    disp);
  setText('stat-alquiler',alq);
  setText('stat-venta',   venta);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ════════════════════════════════════
// FILTROS
// ════════════════════════════════════
function filtrarEstado(val, btn) {
  document.querySelectorAll('.filter-estado').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderCatalogo(val, filtroTipoActivo);
}
function filtrarTipo(val, btn) {
  document.querySelectorAll('.filter-tipo').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderCatalogo(filtroActivo, val);
}

// ════════════════════════════════════
// SELECCIÓN DE PROPIEDADES
// ════════════════════════════════════
function toggleSeleccion(id) {
  const prop = propiedades.find(p => p.id === id);
  if (!prop || prop.estado !== 'disponible') return;
  const idx = seleccionados.indexOf(id);
  if (idx >= 0) seleccionados.splice(idx, 1);
  else          seleccionados.push(id);

  const card = document.getElementById('card-' + id);
  if (card) {
    card.classList.toggle('selected-card', seleccionados.includes(id));
    const btn = card.querySelector('.prop-actions .btn-primary, .prop-actions .btn-danger');
    if (btn) {
      const sel = seleccionados.includes(id);
      btn.className = `btn btn-sm ${sel ? 'btn-danger' : 'btn-primary'}`;
      btn.textContent = sel ? '✕ Quitar' : '+ Seleccionar';
    }
  }
  actualizarPanelReserva();
}

function actualizarPanelReserva() {
  const panel = document.getElementById('reservation-panel');
  const count = seleccionados.length;
  if (count === 0) { panel.classList.remove('visible'); return; }
  panel.classList.add('visible');
  const costo  = count * PRECIO_POR_LUGAR;
  setText('res-count-num',   count);
  setText('res-cost-total',  `${costo} Bs`);
  const nombres = seleccionados.map(id => {
    const p = propiedades.find(x => x.id === id);
    return p ? p.nombre : id;
  }).join(', ');
  setText('res-items-list', nombres);
}

// ════════════════════════════════════
// MODAL DETALLE
// ════════════════════════════════════
function abrirModal(id) {
  const p = propiedades.find(x => x.id === id);
  if (!p) return;

  document.getElementById('modal-prop-title').textContent = p.nombre;

  // Galería
  const galleryEl = document.getElementById('modal-gallery');
  if (p.imagenes && p.imagenes.length > 0) {
    galleryEl.innerHTML = p.imagenes.slice(0, 5).map(url =>
      `<img src="${url}" alt="${p.nombre}" onclick="abrirImagen('${url}')">`
    ).join('');
    galleryEl.style.display = 'grid';
  } else {
    galleryEl.innerHTML = '';
    galleryEl.style.display = 'none';
  }

  const precio = p.moneda === '$' ? `$${Number(p.precio).toLocaleString()}` : `${Number(p.precio).toLocaleString()} Bs`;
  document.getElementById('modal-detalles').innerHTML = `
    <div class="detail-row"><span class="detail-label">Tipo</span><span class="detail-value">${p.tipo === 'alquiler' ? 'Alquiler' : 'Venta'}</span></div>
    <div class="detail-row"><span class="detail-label">Zona</span><span class="detail-value">${p.zona || '—'}</span></div>
    <div class="detail-row"><span class="detail-label">Precio</span><span class="detail-value" style="font-family:var(--font-display);font-size:1.3rem;color:var(--gold-dark);">${precio}${p.tipo === 'alquiler' ? '/mes' : ''}</span></div>
    <div class="detail-row"><span class="detail-label">Estado</span><span class="detail-value">${p.estado}</span></div>
    ${p.m2 ? `<div class="detail-row"><span class="detail-label">Superficie</span><span class="detail-value">${p.m2} m²</span></div>` : ''}
    ${p.habitaciones ? `<div class="detail-row"><span class="detail-label">Habitaciones</span><span class="detail-value">${p.habitaciones}</span></div>` : ''}
    ${p.banos ? `<div class="detail-row"><span class="detail-label">Baños</span><span class="detail-value">${p.banos}</span></div>` : ''}
    ${p.pisos ? `<div class="detail-row"><span class="detail-label">Piso</span><span class="detail-value">${p.pisos}</span></div>` : ''}
  `;

  document.getElementById('modal-descripcion').textContent = p.descripcion || '';

  const servEl = document.getElementById('modal-servicios');
  if (p.servicios && p.servicios.length > 0) {
    servEl.innerHTML = `<div style="margin-bottom:0.6rem;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--ink-3);">Servicios incluidos</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">${p.servicios.map(s => `<span class="feature-tag">✓ ${s}</span>`).join('')}</div>`;
  } else {
    servEl.innerHTML = '';
  }

  const isSelected = seleccionados.includes(id);
  const contactEl  = document.getElementById('modal-contacto');
  if (isSelected || p.estado === 'reservado') {
    contactEl.innerHTML = `
      <div class="contact-box">
        <div>
          <div class="contact-name">${p.contactoNombre || 'Asesor'}</div>
          <div class="contact-phone">${p.contactoTelefono || '—'}</div>
        </div>
        <a href="https://wa.me/${(p.contactoTelefono || '').replace(/\D/g,'')}" target="_blank" class="wa-btn">
          <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.121 1.532 5.853L.057 23.386a.5.5 0 0 0 .604.629l5.703-1.495A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22a9.95 9.95 0 0 1-5.113-1.406l-.366-.218-3.785.993.997-3.647-.24-.378A9.96 9.96 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
          WhatsApp
        </a>
      </div>`;
  } else {
    contactEl.innerHTML = `<div class="alert alert-info show" style="margin-bottom:0;">💡 Selecciona esta propiedad y realiza tu reserva para ver el contacto y la dirección exacta.</div>`;
  }

  const dirEl = document.getElementById('modal-direccion');
  if (isSelected && p.ubicacionExacta) {
    dirEl.innerHTML = `<div style="margin-top:1rem;padding:1rem;background:var(--success-bg);border-radius:var(--radius);border:1px solid rgba(45,106,79,0.25);font-size:0.85rem;color:var(--success);"><strong>📍 Dirección:</strong> ${p.ubicacionExacta}</div>`;
  } else if (!isSelected) {
    dirEl.innerHTML = `<div style="margin-top:1rem;padding:1rem;background:var(--warning-bg);border-radius:var(--radius);border:1px solid rgba(201,168,76,0.3);font-size:0.82rem;color:var(--warning);">🔒 La dirección exacta se revela después de confirmar tu pago de reserva (1 Bs).</div>`;
  } else {
    dirEl.innerHTML = '';
  }

  const btnModal = document.getElementById('modal-btn-reservar');
  if (p.estado === 'disponible') {
    const sel = seleccionados.includes(id);
    btnModal.textContent = sel ? '✕ Quitar selección' : '+ Seleccionar';
    btnModal.className   = `btn ${sel ? 'btn-outline' : 'btn-primary'}`;
    btnModal.onclick     = () => { toggleSeleccion(id); cerrarModal('modal-prop'); };
    btnModal.disabled    = false;
  } else {
    btnModal.textContent = p.estado === 'vendido' ? 'Vendido' : 'No disponible';
    btnModal.disabled    = true;
    btnModal.className   = 'btn btn-outline';
  }
  document.getElementById('modal-prop').classList.add('open');
}

function abrirImagen(url) { window.open(url, '_blank'); }

function irAReserva() {
  if (seleccionados.length === 0) {
    mostrarAlerta('alert-catalogo', 'error', 'Selecciona al menos una propiedad para reservar.');
    return;
  }
  showPage('reserva', document.querySelector('nav button[data-page="reserva"]'));
  renderResumenReserva();
  actualizarInfoPago();
}

function renderResumenReserva() {
  const count = seleccionados.length;
  const costo = count * PRECIO_POR_LUGAR;
  const summaryEl = document.getElementById('res-summary-items');
  if (summaryEl) {
    summaryEl.innerHTML = seleccionados.map(id => {
      const p = propiedades.find(x => x.id === id);
      if (!p) return '';
      const precio = p.moneda === '$' ? `$${Number(p.precio).toLocaleString()}` : `${Number(p.precio).toLocaleString()} Bs`;
      return `<div class="selected-place-item">
        <span class="place-item-name">${p.nombre} <small style="color:var(--ink-3);">(${p.zona})</small></span>
        <span class="place-item-price">${precio}</span>
      </div>`;
    }).join('');
  }
  setText('res-count-badge', count);
  setText('res-costo-total', `${costo} Bs`);
  const notaEl = document.getElementById('nota-envio');
  if (notaEl) {
    notaEl.textContent = count > 1
      ? `${count} lugares seleccionados. Total: ${costo} Bs (${PRECIO_POR_LUGAR} Bs por lugar). Pago parcial = primeros lugares en orden de selección.`
      : `1 lugar seleccionado. Costo de reserva: ${costo} Bs.`;
  }
  // Mostrar nota parcial
  const notaParcialEl = document.getElementById('nota-parcial');
  if (notaParcialEl) notaParcialEl.style.display = count > 1 ? 'flex' : 'none';

  // Generar QR de pago simulado
  generarQRPago(costo);
}

// ════════════════════════════════════
// QR DE PAGO SIMULADO
// ════════════════════════════════════
function generarQRPago(costo) {
  const urlPago    = CONFIG.urlPago;
  const infoPagoEl = document.getElementById('info-pago-display');
  if (!infoPagoEl) return;

  const qrData = urlPago
    ? `INMOBILIA|PAGO|${costo}Bs|${urlPago}`
    : `INMOBILIA|SIMULADO|${costo}Bs|${new Date().getTime()}`;

  // Generar QR en SVG usando algoritmo simple (matriz de módulos)
  const qrSvg = generarQRSvg(qrData, 160);

  infoPagoEl.innerHTML = `
    <div style="display:flex;gap:1.5rem;align-items:flex-start;flex-wrap:wrap;">
      <div style="flex-shrink:0;">
        <div style="font-size:0.65rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--ink-3);margin-bottom:6px;text-align:center;">QR de Pago</div>
        <div style="background:#fff;padding:8px;border-radius:8px;border:1px solid var(--border);display:inline-block;">
          ${qrSvg}
        </div>
        <div style="font-size:0.62rem;color:var(--ink-3);text-align:center;margin-top:4px;">${urlPago ? 'Pago real' : 'QR simulado'}</div>
      </div>
      <div style="flex:1;min-width:150px;">
        <div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--ink-3);margin-bottom:6px;">Monto a pagar</div>
        <div style="font-family:var(--font-display);font-size:2rem;color:var(--gold-dark);font-weight:300;line-height:1;">${costo} Bs</div>
        <div style="font-size:0.72rem;color:var(--ink-3);margin-top:4px;">${PRECIO_POR_LUGAR} Bs por lugar reservado</div>
        ${urlPago ? `<div style="margin-top:8px;font-size:0.75rem;color:var(--ink-2);word-break:break-all;">${urlPago}</div>` : '<div style="margin-top:8px;font-size:0.72rem;color:var(--warning);padding:6px 10px;background:var(--warning-bg);border-radius:4px;">⚠ Configura tu URL de pago en Configuración</div>'}
        <div style="margin-top:8px;font-size:0.72rem;color:var(--ink-3);">Escanea el QR o transfiere al número indicado, luego sube tu comprobante.</div>
      </div>
    </div>`;
}

// Generador de QR SVG simplificado (patrón visual representativo)
function generarQRSvg(data, size) {
  // Pseudo-QR basado en hash del data — visual representativo
  const hash = cyrb53(data);
  const cells = 21;
  const cell  = size / cells;
  let rects   = '';

  // Patrón de posición (esquinas fijas — igual que QR real)
  const addFinder = (ox, oy) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r===0||r===6||c===0||c===6;
        const inner  = r>=2&&r<=4&&c>=2&&c<=4;
        if (border || inner) {
          rects += `<rect x="${(ox+c)*cell}" y="${(oy+r)*cell}" width="${cell}" height="${cell}" fill="#14120E"/>`;
        }
      }
    }
  };
  addFinder(0, 0);
  addFinder(cells-7, 0);
  addFinder(0, cells-7);

  // Datos pseudo-aleatorios basados en hash
  let seed = hash;
  const rand = () => { seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 0xffffffff; };

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      // Evitar zonas de finder patterns
      const inFinder = (r<8&&c<8)||(r<8&&c>=cells-8)||(r>=cells-8&&c<8);
      if (inFinder) continue;
      if (rand() > 0.5) {
        rects += `<rect x="${c*cell}" y="${r*cell}" width="${cell}" height="${cell}" fill="#14120E"/>`;
      }
    }
  }

  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="white"/>
    ${rects}
  </svg>`;
}

// Hash rápido no-criptográfico
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1>>>16), 2246822507) ^ Math.imul(h2 ^ (h2>>>13), 3266489909);
  h2 = Math.imul(h2 ^ (h2>>>16), 2246822507) ^ Math.imul(h1 ^ (h1>>>13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1>>>0);
}

function actualizarInfoPago() {
  const urlPago = CONFIG.urlPago;
  const infoPagoEl = document.getElementById('info-pago-display');
  if (!infoPagoEl) return;
  // Si ya hay selección, el QR se genera en renderResumenReserva
  if (seleccionados.length > 0) return;
  // Sin selección, mostrar info básica
  if (urlPago) {
    const qrSvg = generarQRSvg(urlPago, 140);
    infoPagoEl.innerHTML = `
      <div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap;">
        <div style="background:#fff;padding:6px;border-radius:6px;border:1px solid var(--border);">${qrSvg}</div>
        <div>
          <div style="font-size:0.82rem;color:var(--ink-2);margin-bottom:4px;">Realiza tu pago a:</div>
          <div style="font-family:var(--font-display);font-size:1.1rem;color:var(--gold-dark);word-break:break-all;">${urlPago}</div>
          <div style="font-size:0.72rem;color:var(--ink-3);margin-top:4px;">Sube el comprobante después de pagar.</div>
        </div>
      </div>`;
  } else {
    infoPagoEl.innerHTML = `<p style="font-size:0.85rem;color:var(--ink-2);">Configura tu URL de pago QR en <strong>Configuración</strong> para que aparezca aquí.</p>`;
  }
}

// ════════════════════════════════════
// UPLOAD COMPROBANTE
// ════════════════════════════════════
function previewComprobante(input) {
  const zone = document.getElementById('upload-zone-res');
  if (input.files && input.files[0]) {
    const file = input.files[0];
    zone.classList.add('has-file');
    zone.innerHTML = `
      <div class="upload-icon">✓</div>
      <div><strong>${file.name}</strong></div>
      <div style="font-size:0.72rem;margin-top:4px;color:inherit;">${(file.size/1024).toFixed(0)} KB · Comprobante listo</div>`;
  }
}

// ════════════════════════════════════
// ENVIAR RESERVA → Apps Script
// ════════════════════════════════════
async function enviarReserva() {
  const nombre = document.getElementById('res-nombre').value.trim();
  const email  = document.getElementById('res-email').value.trim();
  const cel    = document.getElementById('res-celular').value.trim();
  const notas  = document.getElementById('res-notas').value.trim();

  if (!nombre || !email || !cel) {
    mostrarAlerta('alert-reserva', 'error', 'Por favor completa nombre, correo y celular.');
    return;
  }
  if (seleccionados.length === 0) {
    mostrarAlerta('alert-reserva', 'error', 'No tienes lugares seleccionados.');
    return;
  }

  const fileInput  = document.getElementById('file-comprobante-res');
  let imagenBase64 = '';
  let imagenNombre = '';
  if (fileInput.files && fileInput.files[0]) {
    imagenNombre = fileInput.files[0].name;
    imagenBase64 = await fileToBase64(fileInput.files[0]);
  }

  const count = seleccionados.length;
  const costo = count * PRECIO_POR_LUGAR;

  const lugaresSeleccionados = seleccionados.map(id => {
    const p = propiedades.find(x => x.id === id);
    return p ? { id: p.id, nombre: p.nombre, zona: p.zona, tipo: p.tipo } : null;
  }).filter(Boolean);

  const waUrl = `https://wa.me/${cel.replace(/\D/g, '')}`;

  const payload = {
    action: 'registrarReserva',
    nombre, email, celular: cel, notas,
    cantidadLugares: count,
    costoTotal: costo,
    lugaresSolicitados: JSON.stringify(lugaresSeleccionados),
    lugaresIds: seleccionados.join(','),
    waUrl,
    imagen: imagenBase64,
    imagenNombre,
    timestamp: new Date().toISOString(),
    estado: 'Pendiente verificación',
  };

  const btn = document.getElementById('btn-enviar-reserva');
  btn.innerHTML = '<span class="loader"></span>Enviando...';
  btn.disabled  = true;

  // Intentar enviar al servidor con timeout de 10s
  try {
    if (CONFIG.scriptUrl) {
      const controller = new AbortController();
      const timeoutId  = setTimeout(() => controller.abort(), 10000);
      await fetch(CONFIG.scriptUrl, {
        method:  'POST',
        mode:    'no-cors',           // ← evita el error CORS completamente
        body:    JSON.stringify(payload),
        headers: { 'Content-Type': 'text/plain' },
        signal:  controller.signal,
      });
      clearTimeout(timeoutId);
    }
  } catch (e) {
    console.warn('Fetch falló, guardando solo local:', e.message);
  }

  // Siempre guardar local y mostrar éxito
  try {
    const registros = Storage.getJSON('registros', []);
    const idN = 'RES-' + Date.now().toString().slice(-6);
    registros.push({ ...payload, nReserva: idN, timestamp: new Date().toLocaleString() });
    Storage.setJSON('registros', registros);
  } catch(e) {
    console.warn('No se pudo guardar local:', e);
  }

  mostrarModalExito({ nombre, cel, count, costo, lugaresSeleccionados, waUrl });
  limpiarFormReserva();

  btn.innerHTML = '<i class="bi bi-send-check"></i> Enviar solicitud de reserva';
  btn.disabled  = false;
}
function mostrarModalExito({ nombre, cel, count, costo, lugaresSeleccionados, waUrl }) {
  // Primero cerrar modales abiertos
  document.querySelectorAll('.m-overlay').forEach(m => m.classList.remove('open'));
  
  // Pequeño delay para asegurar que el cierre se procese antes de abrir
  setTimeout(() => {
    document.getElementById('exito-nombre').textContent = nombre;
    document.getElementById('exito-count').textContent  = count;
    document.getElementById('exito-costo').textContent  = `${costo} Bs`;
    document.getElementById('exito-wa-link').href        = waUrl;
    const listEl = document.getElementById('exito-lista');
    if (listEl) {
      listEl.innerHTML = lugaresSeleccionados.map(l =>
        `<div style="padding:5px 0;font-size:0.82rem;">${l.nombre} <small style="color:var(--ink-3);">(${l.zona})</small></div>`
      ).join('');
    }
    document.getElementById('modal-exito').classList.add('open');
  }, 50);
}

function limpiarFormReserva() {
  ['res-nombre','res-email','res-celular','res-notas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const zone = document.getElementById('upload-zone-res');
  if (zone) {
    zone.classList.remove('has-file');
    zone.innerHTML = `<div class="upload-icon">📎</div><div>Clic para subir comprobante de pago</div><div style="font-size:0.72rem;margin-top:4px;color:var(--ink-3);">JPG, PNG o PDF · Máx 10MB</div>`;
  }
  seleccionados = [];
  actualizarPanelReserva();
  renderCatalogo();
}

// ════════════════════════════════════
// REGISTROS
// ════════════════════════════════════
function cargarRegistros() {
  const datos = Storage.getJSON('registros', []);
  registrosData = datos;
  renderTablaRegistros(datos);
}

function renderTablaRegistros(datos) {
  const tbody = document.getElementById('tbody-registros');
  if (!tbody) return;
  if (!datos.length) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:2rem;color:var(--ink-3);">Sin registros aún.</td></tr>';
    return;
  }
  const estadoClass = {
    'Pendiente verificación': 'badge-reservado',
    'Verificado':             'badge-disponible',
    'Rechazado':              'badge-arrendado',
  };
  tbody.innerHTML = datos.slice().reverse().map((r, i) => `
    <tr>
      <td><strong>${r.nReserva || '—'}</strong></td>
      <td style="font-size:0.75rem;">${r.timestamp || '—'}</td>
      <td>${r.nombre || '—'}</td>
      <td>${r.celular || '—'}</td>
      <td style="font-size:0.75rem;">${r.email || '—'}</td>
      <td style="text-align:center;">${r.cantidadLugares || '—'}</td>
      <td style="text-align:center;font-weight:500;color:var(--gold-dark);">${r.costoTotal || '—'} Bs</td>
      <td>${r.urlComprobante ? `<a href="${r.urlComprobante}" target="_blank" style="color:var(--gold-dark);font-size:0.75rem;">Ver</a>` : '<span style="color:var(--ink-3);font-size:0.75rem;">Sin comprobante</span>'}</td>
      <td>
        <span class="badge ${estadoClass[r.estado] || 'badge-reservado'}" style="position:static;">${r.estado || 'Pendiente'}</span>
        <button class="btn btn-outline btn-sm" style="margin-top:4px;" onclick="cambiarEstadoRegistro(${datos.length - 1 - i})">✏️</button>
      </td>
    </tr>`).join('');
}

function cambiarEstadoRegistro(i) {
  const datos   = Storage.getJSON('registros', []);
  const estados = ['Pendiente verificación', 'Verificado', 'Rechazado'];
  const actual  = datos[i].estado || 'Pendiente verificación';
  datos[i].estado = estados[(estados.indexOf(actual) + 1) % estados.length];
  Storage.setJSON('registros', datos);
  cargarRegistros();
}

function filtrarRegistros() {
  const busq = document.getElementById('buscar-registro').value.toLowerCase();
  const est  = document.getElementById('filtro-estado-reg').value;
  const datos = Storage.getJSON('registros', []);
  const filtrado = datos.filter(r =>
    (!busq || (r.nombre + r.email + r.celular + (r.lugaresIds || '')).toLowerCase().includes(busq)) &&
    (!est  || r.estado === est)
  );
  renderTablaRegistros(filtrado);
}

// ════════════════════════════════════
// CONFIGURACIÓN
// ════════════════════════════════════
function cargarConfig() {
  setVal('cfg-script-url', CONFIG.scriptUrl);
  setVal('cfg-sheet-id',   CONFIG.sheetId);
  setVal('cfg-drive-id',   CONFIG.driveId);
  setVal('cfg-email',      CONFIG.email);
  setVal('cfg-url-pago',   CONFIG.urlPago);
  renderGasCode();
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val || '';
}

function guardarConfig() {
  const keys = {
    'cfg_script_url': 'cfg-script-url',
    'cfg_sheet_id':   'cfg-sheet-id',
    'cfg_drive_id':   'cfg-drive-id',
    'cfg_email':      'cfg-email',
    'cfg_url_pago':   'cfg-url-pago',
  };
  for (const [k, domId] of Object.entries(keys)) {
    const el = document.getElementById(domId);
    if (el) {
      Storage.set(k, el.value);
      // Actualizar ENV en memoria también
      const envMap = { cfg_script_url:'SCRIPT_URL', cfg_sheet_id:'SHEET_ID', cfg_drive_id:'DRIVE_FOLDER_ID', cfg_email:'EMAIL_NOTIF', cfg_url_pago:'URL_PAGO' };
      if (window.ENV && envMap[k]) window.ENV[envMap[k]] = el.value;
    }
  }
  mostrarAlerta('alert-config', 'success', '✓ Configuración guardada correctamente.');
  renderGasCode();
}

async function probarConexion() {
  const url = Storage.get('cfg_script_url') || '';
  if (!url) {
    mostrarAlerta('alert-config', 'error', 'Ingresa primero la URL del Web App y guarda la configuración.');
    return;
  }
  const btn = document.getElementById('btn-probar-conexion');
  if (btn) { btn.innerHTML = '<span class="loader"></span>Probando...'; btn.disabled = true; }

  try {
    const r = await fetch(url + '?action=ping', { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    mostrarAlerta('alert-config', 'success', '✓ Conexión exitosa: ' + (d.status || JSON.stringify(d)));
  } catch (e) {
    mostrarAlerta('alert-config', 'error', '✗ Sin conexión. Verifica la URL y los permisos del Web App (debe ser "Cualquier persona").');
  } finally {
    if (btn) { btn.innerHTML = '<i class="bi bi-wifi"></i> Probar conexión'; btn.disabled = false; }
  }
}

async function recargarPropiedades() {
  await cargarPropiedades();
  mostrarAlerta('alert-config', 'success', `✓ Propiedades recargadas: ${propiedades.length} encontradas.`);
}

function copiarCodigo() {
  const code = document.getElementById('gas-code');
  if (!code) return;
  navigator.clipboard.writeText(code.textContent)
    .then(() => mostrarAlerta('alert-config', 'success', '✓ Código copiado al portapapeles.'))
    .catch(() => mostrarAlerta('alert-config', 'error', 'No se pudo copiar. Selecciona el texto manualmente.'));
}

function renderGasCode() {
  const el = document.getElementById('gas-code');
  if (!el) return;
  const sheetId = Storage.get('cfg_sheet_id') || 'TU_SHEET_ID';
  const driveId = Storage.get('cfg_drive_id') || 'TU_FOLDER_ID';
  const email   = Storage.get('cfg_email')    || 'TU_EMAIL';
  el.textContent = generarGasCode(sheetId, driveId, email);
}

function generarGasCode(sheetId, driveId, email) {
  return `// INMOBILIA — Google Apps Script v3.0
// Pegar en: script.google.com → Nuevo proyecto
// Implementar → Nueva implementación → Web App
//   Ejecutar como: Yo  |  Acceso: Cualquier persona

const SHEET_ID    = '${sheetId}';
const DRIVE_ID    = '${driveId}';
const EMAIL_NOTIF = '${email}';

// Columnas hoja CLIENTES (se crea automáticamente)
const COLS_CLIENTES = [
  'N° solicitud','Time Stamp','Nombre','Celular','Correo',
  'Solicitud','URL PAGO','cantidad de casas','cantidad de pago',
  'Casas a enviar','agregar direcciones y telefono','URL WHATSAPP',
  'Estado','Notas','IDs Lugares','URL Comprobante'
];

const COLS_PROPIEDADES = [
  'ID','Nombre','Tipo','Zona','Precio','Moneda','Estado',
  'M2','Habitaciones','Baños','Pisos','Descripcion','Servicios',
  'Imagenes','ContactoNombre','ContactoTelefono','UbicacionExacta',
  'FechaCreacion','Activo'
];

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'ping';
  if (action === 'ping')           return jsonResp({ status: 'API OK', version: '3.0' });
  if (action === 'getPropiedades') return getPropiedades();
  return jsonResp({ error: 'Acción no reconocida' });
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'registrarReserva') return registrarReserva(data);
    return jsonResp({ success: false, error: 'Acción no válida' });
  } catch(err) {
    return jsonResp({ success: false, error: err.toString() });
  }
}

function getPropiedades() {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  let sheet   = ss.getSheetByName('Propiedades');
  if (!sheet) { sheet = crearSheetPropiedades(ss); return jsonResp({ propiedades:[], message:'Sheet creado.' }); }
  const rows  = sheet.getDataRange().getValues();
  if (rows.length <= 1) return jsonResp({ propiedades:[] });
  const headers = rows[0];
  const propiedades = rows.slice(1)
    .filter(r => r[headers.indexOf('Activo')] !== 'NO')
    .map(r => {
      const o = {}; headers.forEach((h,i) => o[h]=r[i]);
      o.imagenes  = o.Imagenes  ? String(o.Imagenes).split('|').map(s=>s.trim()).filter(Boolean) : [];
      o.servicios = o.Servicios ? String(o.Servicios).split(',').map(s=>s.trim()).filter(Boolean) : [];
      o.id=String(o.ID||''); o.nombre=String(o.Nombre||'');
      o.tipo=String(o.Tipo||'alquiler').toLowerCase();
      o.zona=String(o.Zona||''); o.precio=parseFloat(o.Precio)||0;
      o.moneda=String(o.Moneda||'Bs'); o.estado=String(o.Estado||'disponible').toLowerCase();
      o.m2=parseInt(o.M2)||0; o.habitaciones=parseInt(o.Habitaciones)||0;
      o.banos=parseInt(o['Baños'])||0; o.pisos=parseInt(o.Pisos)||0;
      o.descripcion=String(o.Descripcion||'');
      o.contactoNombre=String(o.ContactoNombre||'');
      o.contactoTelefono=String(o.ContactoTelefono||'');
      o.ubicacionExacta=String(o.UbicacionExacta||'');
      return o;
    });
  return jsonResp({ propiedades });
}

function registrarReserva(data) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  let sheet   = ss.getSheetByName('Clientes');
  if (!sheet) sheet = crearSheetClientes(ss);

  const ultimaFila = sheet.getLastRow();
  let num = ultimaFila <= 1 ? 1
    : parseInt(String(sheet.getRange(ultimaFila,1).getValue()).replace('RES-',''))+1||ultimaFila;
  const nReserva  = 'RES-' + String(num).padStart(4,'0');
  const fecha     = new Date();
  const urlPago   = data.urlPagoConfig || '';

  // Calcular casas a enviar (cantidad pagada / precio por lugar)
  const cantPagada  = parseFloat(data.costoTotal) || 0;
  const casasEnviar = Math.min(cantPagada, parseInt(data.cantidadLugares)||0);

  let imagenUrl = '';
  if (data.imagen) {
    try {
      const folder  = DriveApp.getFolderById(DRIVE_ID);
      const nombre  = nReserva+'_'+(data.imagenNombre||'comprobante.jpg');
      const bytes   = Utilities.base64Decode(data.imagen);
      const mime    = (data.imagenNombre||'').toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg';
      const file    = folder.createFile(Utilities.newBlob(bytes,mime,nombre));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      imagenUrl = file.getUrl();
    } catch(e) { Logger.log('Drive: '+e); }
  }

  const waUrl = data.waUrl || 'https://wa.me/'+(data.celular||'').replace(/\\D/g,'');

  // Lugares solicitados como string legible
  let lugaresStr = '';
  try { lugaresStr = JSON.parse(data.lugaresSolicitados||'[]').map(l=>l.nombre).join(', '); }
  catch(e) { lugaresStr = data.lugaresSolicitados||''; }

  // Direcciones y teléfonos de los lugares solicitados (para columna "agregar dir y tel")
  // Se deja vacío para que el admin lo complete manualmente post-verificación
  const dirTel = '(completar tras verificar pago)';

  sheet.appendRow([
    nReserva, fecha,
    data.nombre||'', data.celular||'', data.email||'',
    lugaresStr, urlPago,
    data.cantidadLugares||0, data.costoTotal||0,
    casasEnviar, dirTel, waUrl,
    'Pendiente verificación', data.notas||'', data.lugaresIds||'',
    imagenUrl
  ]);

  // Email al admin
  try {
    MailApp.sendEmail(EMAIL_NOTIF,
      '🏠 NUEVA RESERVA '+nReserva+' — '+data.nombre,
      'N° RESERVA: '+nReserva+'\\nFecha: '+fecha.toLocaleString()+
      '\\nCliente: '+data.nombre+'\\nCelular: '+data.celular+'\\nEmail: '+data.email+
      '\\nLugares: '+data.cantidadLugares+'\\nCosto: '+data.costoTotal+' Bs'+
      '\\nSolicitud: '+lugaresStr+'\\nComprobante: '+(imagenUrl||'No subido')+
      '\\nWhatsApp: '+waUrl+'\\n\\nSheet: https://docs.google.com/spreadsheets/d/'+SHEET_ID
    );
  } catch(e) { Logger.log('Mail: '+e); }

  return jsonResp({ success:true, id:nReserva, imagenUrl });
}

function crearSheetClientes(ss) {
  const sheet = ss.insertSheet('Clientes');
  sheet.getRange(1,1,1,COLS_CLIENTES.length).setValues([COLS_CLIENTES]);
  sheet.getRange(1,1,1,COLS_CLIENTES.length)
    .setBackground('#14120E').setFontColor('#C9A84C').setFontWeight('bold').setFontSize(11);
  sheet.setFrozenRows(1);
  // Resaltar columna "cantidad de pago" en verde (col 9)
  sheet.getRange(1,9).setBackground('#00C853').setFontColor('#000');
  sheet.setColumnWidth(1,100); sheet.setColumnWidth(2,140);
  sheet.setColumnWidth(3,160); sheet.setColumnWidth(4,120);
  sheet.setColumnWidth(5,180); sheet.setColumnWidth(6,250);
  sheet.setColumnWidth(7,200); sheet.setColumnWidth(8,80);
  sheet.setColumnWidth(9,100); sheet.setColumnWidth(10,80);
  sheet.setColumnWidth(11,220); sheet.setColumnWidth(12,200);
  sheet.setColumnWidth(13,140); sheet.setColumnWidth(14,180);
  sheet.setColumnWidth(15,150); sheet.setColumnWidth(16,200);
  Logger.log('Sheet "Clientes" creado.');
  return sheet;
}

function crearSheetPropiedades(ss) {
  const sheet = ss.insertSheet('Propiedades');
  sheet.getRange(1,1,1,COLS_PROPIEDADES.length).setValues([COLS_PROPIEDADES]);
  sheet.getRange(1,1,1,COLS_PROPIEDADES.length)
    .setBackground('#14120E').setFontColor('#C9A84C').setFontWeight('bold').setFontSize(11);
  sheet.setFrozenRows(1);
  sheet.appendRow(['P001','Ejemplo Depto','alquiler','Zona Norte',1800,'Bs','disponible',75,2,1,3,'Descripción...','Agua,Parqueo','','Asesor','+591 70000001','Calle Ejemplo 123',new Date(),'SI']);
  return sheet;
}

function jsonResp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
}

// ════════════════════════════════════
// UTILIDADES
// ════════════════════════════════════
function mostrarAlerta(id, tipo, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `alert alert-${tipo} show`;
  el.textContent = msg;
  setTimeout(() => el.classList.remove('show'), 6000);
}

function cerrarModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result.split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// ════════════════════════════════════
// INIT
// ════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  cargarPropiedades();
  actualizarInfoPago();

  // Actualizar QR cuando se va a la página de reserva
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.page === 'reserva') {
        setTimeout(() => { renderResumenReserva(); }, 50);
      }
    });
  });

  // Nota parcial
  const notaEl = document.getElementById('nota-parcial');
  if (notaEl) {
    setInterval(() => {
      notaEl.style.display = (typeof seleccionados !== 'undefined' && seleccionados.length > 1) ? 'flex' : 'none';
    }, 500);
  }
});