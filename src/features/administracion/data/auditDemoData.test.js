import { describe, expect, it } from 'vitest';

import { AUDIT_ACTION } from '../types/auditAction.js';
import { AUDIT_STATUS } from '../types/auditStatus.js';
import {
  AUDIT_DEMO_SCENARIO,
  getAuditDemoScenario,
} from '../utils/auditDemoScenario.js';
import { DEMO_AUDIT_RECORDS } from './auditDemoData.js';

describe('Catálogos de auditoría (RF-123)', () => {
  it('es el espejo de accion_admin_enum del backend', () => {
    expect(new Set(Object.values(AUDIT_ACTION))).toEqual(new Set([
      'ACCESO_MODULO', 'CONSULTA_PARTICIPANTE', 'CONSULTA_AGREGADA', 'EXPORTACION_DATOS',
      'CONFIGURACION_UMBRALES', 'CONFIGURACION_NOTIFICACIONES', 'GESTION_MENSAJES_NOTIFICACION',
      'GESTION_CONTENIDO_NARRATIVO', 'GESTION_COHORTE', 'GESTION_PARTICIPANTE_COHORTE', 'GESTION_PAUSA',
      'AUTORIZACION_TRANSICION', 'GESTION_PERMISO_INDIVIDUAL', 'GESTION_ALERTA', 'VALIDACION_MAPEO_NARRATIVO',
      'DESCARGA_REPORTE', 'INTENTO_ACCESO_NO_AUTORIZADO', 'INTENTO_ESCRITURA_BLOQUEADO',
      'INTENTO_EXTRACCION_RESTRINGIDA', 'REGISTRO', 'MODIFICACION', 'ELIMINACION', 'CONSULTA_DIARIO',
      'CAMBIO_MODALIDAD_ACCESO',
    ]));
    expect(Object.values(AUDIT_ACTION)).toHaveLength(24);
    expect(Object.isFrozen(AUDIT_ACTION)).toBe(true);
  });

  it('los estados son EXITOSA, FALLIDA y DENEGADA', () => {
    expect(Object.values(AUDIT_STATUS)).toEqual(['EXITOSA', 'FALLIDA', 'DENEGADA']);
  });
});

describe('Registros ficticios de auditoría', () => {
  it('usan acciones del catálogo, una no clasificada y los tres estados', () => {
    const actions = new Set(DEMO_AUDIT_RECORDS.map(({ action }) => action));

    expect([...actions].filter((action) => !Object.values(AUDIT_ACTION).includes(action))).toEqual(['ACCION_NO_DEFINIDA']);
    expect(new Set(DEMO_AUDIT_RECORDS.map(({ status }) => status))).toEqual(new Set(Object.values(AUDIT_STATUS)));
  });

  it('cubren personal, estudiante, rol no reconocido e intento sin identidad', () => {
    const roles = DEMO_AUDIT_RECORDS.map(({ actor }) => actor?.role ?? null);

    expect(new Set(roles)).toEqual(new Set(['ADMINISTRATIVO', 'COORDINADOR_PSI', 'ESTUDIANTE', 'ROL_NO_DEFINIDO', null]));
  });

  it('tienen marcas temporales distintas e identificadores únicos', () => {
    expect(new Set(DEMO_AUDIT_RECORDS.map(({ timestamp }) => timestamp)).size).toBe(DEMO_AUDIT_RECORDS.length);
    expect(new Set(DEMO_AUDIT_RECORDS.map(({ id }) => id)).size).toBe(DEMO_AUDIT_RECORDS.length);
  });

  it('incluyen campos adicionales que la interfaz debe descartar', () => {
    const extra = DEMO_AUDIT_RECORDS.flatMap((record) =>
      Object.keys(record).filter((key) => !['id', 'action', 'resource', 'timestamp', 'status', 'actor'].includes(key)),
    );

    expect(extra).toEqual(expect.arrayContaining(['ipAddress', 'userId', 'sessionId', 'resourceId', 'userEmail', 'requestBody', 'userAgent']));
  });

  it('solo usan IP de documentación y correos del dominio reservado', () => {
    for (const { ipAddress } of DEMO_AUDIT_RECORDS.filter((record) => record.ipAddress)) {
      expect(ipAddress).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/);
    }
    for (const email of JSON.stringify(DEMO_AUDIT_RECORDS).match(/[\w.]+@[\w.]+/g)) {
      expect(email).toMatch(/@example\.com$/);
    }
  });

  it('no hacen referencia a las cohortes ni participantes de la demostración (E1–E7)', () => {
    expect(JSON.stringify(DEMO_AUDIT_RECORDS)).not.toMatch(/Cohorte|cohorte|demo-cohorte|PART-|demo-participante|demo-candidato/);
  });

  it('son inmutables', () => {
    expect(Object.isFrozen(DEMO_AUDIT_RECORDS)).toBe(true);
    for (const record of DEMO_AUDIT_RECORDS) expect(Object.isFrozen(record)).toBe(true);
  });
});

describe('Escenarios de auditoría (propios, separados de cohortes)', () => {
  it('lee su propia variable; un valor desconocido muestra la lista', () => {
    expect(getAuditDemoScenario({ VITE_M08_AUDIT_SCENARIO: 'denegada' })).toBe(AUDIT_DEMO_SCENARIO.DENIED);
    expect(getAuditDemoScenario({ VITE_M08_AUDIT_SCENARIO: 'otro' })).toBe(AUDIT_DEMO_SCENARIO.LIST);
    expect(getAuditDemoScenario({ VITE_M08_DEMO_SCENARIO: 'error' })).toBe(AUDIT_DEMO_SCENARIO.LIST);
  });
});
