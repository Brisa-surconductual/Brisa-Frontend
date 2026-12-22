import { CRONOGRAMA } from '../../../../shared/utils/constans';
import { apiClient } from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const updateUnitTemporal = async (payload) => {
    try {
        const { data } = await apiClient.patch(`${CRONOGRAMA}/actualizar-unidad-temporal`, payload);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}