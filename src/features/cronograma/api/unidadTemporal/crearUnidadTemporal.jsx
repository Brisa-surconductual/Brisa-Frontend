import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const crearUnidadTemporal = async (unidadTemporal) => {
    try{
        const { data } = await apiClient.post(`${CRONOGRAMA}/crear/unidad-temporal`, unidadTemporal);
        return data;

    }catch (error) {
        throw toApiError(error);
    }
}