// src/utils/exportar.js
// Descargas para reportes: CSV que Excel abre directo (UTF-8 con BOM, separado por ;) y PDF de una tabla (jsPDF)
import { jsPDF } from 'jspdf';

function bajar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const celdaCSV = (v) => {
  const t = String(v ?? '');
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

// columnas: [['clave', 'Título'], …] · filas: objetos
export function descargarCSV(nombre, columnas, filas) {
  const lineas = [columnas.map(([, t]) => celdaCSV(t)).join(';'), ...filas.map((f) => columnas.map(([k]) => celdaCSV(f[k])).join(';'))];
  bajar(new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), nombre);
}

// Tabla en PDF horizontal A4, con encabezado de la marca y filas que pasan de página
export function descargarTablaPDF({ nombre, titulo, subtitulo = '', columnas, filas, pie = '' }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const ancho = 297, margen = 14, util = ancho - margen * 2;
  const anchoCol = util / columnas.length;
  const encabezado = () => {
    doc.setFillColor(15, 39, 64).rect(0, 0, ancho, 22, 'F');
    doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(14).text(titulo, margen, 10);
    doc.setFont('helvetica', 'normal').setFontSize(9).text(`Grupo 15 · Viaje a Cusco${subtitulo ? ` · ${subtitulo}` : ''}`, margen, 17);
    let y = 32;
    doc.setFillColor(231, 236, 241).rect(margen, y - 5.5, util, 8, 'F');
    doc.setTextColor(22, 35, 46).setFont('helvetica', 'bold').setFontSize(9);
    columnas.forEach(([, t], i) => doc.text(String(t), margen + 2 + i * anchoCol, y));
    return y + 8;
  };
  let y = encabezado();
  doc.setFont('helvetica', 'normal');
  filas.forEach((f, n) => {
    if (y > 196) { doc.addPage(); y = encabezado(); doc.setFont('helvetica', 'normal'); }
    if (n % 2) doc.setFillColor(246, 248, 250).rect(margen, y - 5, util, 7, 'F');
    doc.setTextColor(40, 52, 62);
    columnas.forEach(([k], i) => doc.text(String(f[k] ?? ''), margen + 2 + i * anchoCol, y, { maxWidth: anchoCol - 4 }));
    y += 7;
  });
  if (pie) doc.setFont('helvetica', 'bold').setTextColor(22, 35, 46).text(pie, margen, Math.min(y + 6, 204));
  doc.save(nombre);
}
