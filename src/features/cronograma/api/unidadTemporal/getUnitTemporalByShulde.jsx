import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';


export const getUnitTemporalByShulde = async (idCronograma) => {
    try {
        const data = await apiClient.get(`${CRONOGRAMA}/obtener-unidades-temporales/${idCronograma}`);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}
