/*
 * Datos sintéticos de la demo.
 * TODOS LOS DATOS SON FICTICIOS. Los NIF son valores de prueba con dígito de
 * control válido (p. ej. 12345678Z, 00000001R) y no corresponden a personas
 * ni entidades reales. Las direcciones son inventadas.
 * Se cargan en localStorage la primera vez que se abre la aplicación.
 */
(function (ONG) {
  'use strict';

  ONG.SEED = {
    version: 1,
    entidad: {
      denominacion: 'Fundación Brote Solidario',
      nif: 'G12345674',
      direccion: 'Calle de la Esperanza, 12',
      codigoPostal: '50001',
      municipio: 'Zaragoza',
      email: 'hola@brotesolidario.example',
      telefono: '976 000 000',
      acogidaLey49: true,
      registro: 'Registro de Fundaciones (ficticio), n.º 0000',
      firmanteNombre: 'Lucía Ejemplo Prueba',
      firmanteCargo: 'Secretaria del Patronato',
      mision: 'Acompañamos a familias en situación de vulnerabilidad con alimentación, refuerzo escolar y apoyo para encontrar empleo.',
      destino: 'Programas de alimentación, refuerzo escolar y empleo, en cumplimiento de los fines fundacionales'
    },
    donantes: [
      { id: 'd1', tipo: 'fisica', nombre: 'Ana Ficticia Ejemplo', nif: '12345678Z', direccion: 'Calle Inventada, 1, 2.º B', codigoPostal: '50002', municipio: 'Zaragoza' },
      { id: 'd2', tipo: 'fisica', nombre: 'Bruno Prueba Demo', nif: '00000001R', direccion: 'Avenida Imaginaria, 45', codigoPostal: '22001', municipio: 'Huesca' },
      { id: 'd3', tipo: 'fisica', nombre: 'Carmen Simulada Test', nif: '11111111H', direccion: 'Plaza Ficción, 3', codigoPostal: '44001', municipio: 'Teruel' },
      { id: 'd4', tipo: 'juridica', nombre: 'Panadería La Espiga Ficticia, S.L.', nif: 'B76543214', direccion: 'Polígono Ejemplo, nave 7', codigoPostal: '50197', municipio: 'Zaragoza' },
      { id: 'd5', tipo: 'fisica', nombre: 'David Inventado Ruiz', nif: 'X0000000T', direccion: 'Calle Demo, 9', codigoPostal: '28001', municipio: 'Madrid' }
    ],
    donaciones: [
      { id: 'n1', numero: '2024-0001', donanteId: 'd1', fecha: '2024-03-10', importeCent: 10000, formaPago: 'transferencia', periodicidad: 'unica' },
      { id: 'n2', numero: '2024-0002', donanteId: 'd3', fecha: '2024-05-22', importeCent: 5000, formaPago: 'bizum', periodicidad: 'unica' },
      { id: 'n3', numero: '2024-0003', donanteId: 'd4', fecha: '2024-11-30', importeCent: 50000, formaPago: 'transferencia', periodicidad: 'unica' },
      { id: 'n4', numero: '2025-0001', donanteId: 'd1', fecha: '2025-03-12', importeCent: 15000, formaPago: 'transferencia', periodicidad: 'unica' },
      { id: 'n5', numero: '2025-0002', donanteId: 'd2', fecha: '2025-06-01', importeCent: 2000, formaPago: 'tarjeta', periodicidad: 'mensual' },
      { id: 'n6', numero: '2025-0003', donanteId: 'd4', fecha: '2025-12-01', importeCent: 60000, formaPago: 'transferencia', periodicidad: 'unica' },
      { id: 'n7', numero: '2026-0001', donanteId: 'd1', fecha: '2026-02-14', importeCent: 20000, formaPago: 'domiciliacion', periodicidad: 'anual' },
      { id: 'n8', numero: '2026-0002', donanteId: 'd2', fecha: '2026-01-01', importeCent: 2000, formaPago: 'tarjeta', periodicidad: 'mensual' },
      { id: 'n9', numero: '2026-0003', donanteId: 'd2', fecha: '2026-02-01', importeCent: 2000, formaPago: 'tarjeta', periodicidad: 'mensual' },
      { id: 'n10', numero: '2026-0004', donanteId: 'd5', fecha: '2026-04-18', importeCent: 30000, formaPago: 'bizum', periodicidad: 'unica' },
      { id: 'n11', numero: '2026-0005', donanteId: 'd4', fecha: '2026-06-05', importeCent: 75000, formaPago: 'transferencia', periodicidad: 'unica' },
      { id: 'n12', numero: '2026-0006', donanteId: 'd3', fecha: '2026-09-09', importeCent: 4000, formaPago: 'efectivo', periodicidad: 'unica' }
    ],
    consentimientos: []
  };
})(window.ONG = window.ONG || {});
