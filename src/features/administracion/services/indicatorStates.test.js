import { describe, expect, it } from 'vitest';

import { interpretProfileResponse } from './trackingProfileResponse.js';
import { interpretTrackingResponse } from './trackingResponse.js';

const CODE = 'P-7F3A91C2';
const state = (estado) => ({ estado, fecha_ultimo_calculo: null });

const profileBody = (changes = {}) => ({
  codigo_participante: CODE,
  indicadores_adherencia: { tasa_adherencia: 0.41, dias_con_registro: 10 },
  indicadores_progreso: { nivel_progreso: 'EN_AVANCE', unidades_completadas: 4 },
  tendencia_consumo: 'REDUCCION',
  alertas_activas: [],
  fecha_actualizacion: '2026-11-22T05:00:00Z',
  modo_consulta: 'SOLO_LECTURA',
  ...changes,
});

const listBody = (changes = {}) => ({
  items: [
    {
      codigo_participante: CODE,
      nivel_progreso: null,
      tasa_adherencia: 0.41,
      alertas_activas: 0,
      alertas_atendidas: 0,
      alertas_resueltas: 0,
      tipos_alerta_activa: [],
      ...changes,
    },
  ],
  total: 1,
  offset: 0,
  limit: 20,
});

describe('Estado de cálculo de los indicadores (RF-56)', () => {
  it('ficha: conserva el valor y expone solo los estados que hay que avisar', () => {
    const { profile } = interpretProfileResponse(
      profileBody({
        estados_indicadores: {
          tasa_adherencia: state('ERROR_CALCULO'),
          dias_con_registro: state('ACTUALIZADO'),
          tendencia_consumo: state('DESACTUALIZADO'),
          nivel_progreso: null,
        },
      }),
      { code: CODE },
    );

    expect(profile.adherence).toBe(0.41);
    expect(profile.states).toEqual({ adherence: 'ERROR_CALCULO', trend: 'DESACTUALIZADO' });
  });

  it('listado: estado de adherencia y de nivel por participante', () => {
    const [entry] = interpretTrackingResponse(
      listBody({ estado_adherencia: state('CALCULANDO'), estado_nivel: state('ERROR_CALCULO') }),
    ).entries;

    expect(entry.states).toEqual({ adherence: 'CALCULANDO', level: 'ERROR_CALCULO' });
  });

  it('un estado desconocido o mal formado no invalida la respuesta ni se muestra', () => {
    const list = interpretTrackingResponse(listBody({ estado_adherencia: state('OTRO'), estado_nivel: 'x' }));
    const { profile } = interpretProfileResponse(profileBody({ estados_indicadores: 'x' }), { code: CODE });

    expect(list.entries[0]).not.toHaveProperty('states');
    expect(profile).not.toHaveProperty('states');
  });
});
