import { CRONOGRAMA } from '../../../../shared/utils/constans';
import { apiClient } from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

// Los rechazos llegan normalizados con `codigo` y `mensaje` (C-API-4).
export const registerAdministrativeBreak = async (idUsuario, payload) => {
    try {
        const { data } = await apiClient.post(`${CRONOGRAMA}/usuarios/${idUsuario}/pausas-administrativas`, payload);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
};
