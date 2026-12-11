import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { normalizeAccessMode } from '../services/accessMode.js';
import { ACCESS_MODE_ERROR } from '../types/accessMode.js';

const PATH = '/admin/configuracion/acceso-individual';
const REJECTIONS = Object.values(ACCESS_MODE_ERROR);

export async function getAccessMode() {
  let data;
  try {
    ({ data } = await apiClient.get(PATH));
  } catch (error) {
    throw toApiError(error);
  }
  return normalizeAccessMode(data);
}

// El 403 esperado vuelve como rechazo; lo demás se lanza normalizado.
export async function changeAccessMode(mode) {
  try {
    const { data } = await apiClient.put(PATH, { modalidad: mode });
    return { ok: true, mode: data.modalidad, changed: data.cambio === true };
  } catch (error) {
    const problem = toApiError(error);
    const { status, codigo, mensaje } = problem;
    if (status === 403 && REJECTIONS.includes(codigo))
      return { ok: false, status, codigo, mensaje };
    throw problem;
  }
}
